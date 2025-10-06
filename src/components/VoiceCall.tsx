import React, { useRef, useState } from "react"

export default function AiVoiceCall() {
  const remoteAudioRef = useRef<HTMLAudioElement>(null)
  const [connected, setConnected] = useState(false)
  const [loading, setLoading] = useState(false)
  const pcRef = useRef<RTCPeerConnection | null>(null)
  const dcRef = useRef<RTCDataChannel | null>(null)

  // 🧠 Get ephemeral session token from your NestJS backend
  async function createRealtimeSession(): Promise<string> {
    const res = await fetch("http://localhost:3000/ai-call/session", { method: "POST" })
    if (!res.ok) throw new Error("Failed to create realtime session")
    const data = await res.json()
    return data.client_secret
  }

  // 🎤 Start AI voice call
  async function startCall() {
    try {
      setLoading(true)
      const token = await createRealtimeSession()

      const pc = new RTCPeerConnection()
      pcRef.current = pc

      // --- AI audio output setup ---
      const remoteStream = new MediaStream()
      if (remoteAudioRef.current) remoteAudioRef.current.srcObject = remoteStream
      pc.ontrack = (event: RTCTrackEvent) => {
        event.streams[0].getTracks().forEach((track) => remoteStream.addTrack(track))
      }

      // --- Microphone input setup ---
      const localStream = await navigator.mediaDevices.getUserMedia({ audio: true })
      localStream.getTracks().forEach((track) => pc.addTrack(track, localStream))

      // --- DataChannel setup (for events & tool calls) ---
      const dc = pc.createDataChannel("oai-events")
      dcRef.current = dc

      dc.onopen = () => {
        console.log("✅ Data channel open — sending tool definitions")

        // Tell the AI which tools are available
        dc.send(
          JSON.stringify({
            type: "session.update",
            session: {
              tools: [
                {
                  name: "SEND_EMAIL",
                  description: "Send an email to a user with subject and body.",
                  parameters: {
                    type: "object",
                    properties: {
                      to: { type: "string" },
                      subject: { type: "string" },
                      body: { type: "string" },
                    },
                    required: ["to", "subject", "body"],
                  },
                },
                {
                  name: "SCHEDULE_EVENT",
                  description: "Add an event to Google Calendar.",
                  parameters: {
                    type: "object",
                    properties: {
                      title: { type: "string" },
                      description: { type: "string" },
                      startTime: { type: "string" },
                      endTime: { type: "string" },
                      attendees: { type: "array", items: { type: "string" } },
                    },
                    required: ["title", "startTime", "endTime"],
                  },
                },
                {
                  name: "GET_EVENTS",
                  description: "Fetch events from the calendar within a date range.",
                  parameters: {
                    type: "object",
                    properties: {
                      startDate: { type: "string" },
                      endDate: { type: "string" },
                    },
                    required: ["startDate", "endDate"],
                  },
                },
              ],
            },
          })
        )
      }

      // --- Handle incoming AI events ---
      dc.onmessage = async (event) => {
  try {
    const data = JSON.parse(event.data);

    // Detect a tool call event
    if (
      (data.type === "response.output_item.add" && data.item?.type === "tool_call") ||
      (data.type === "response.output_item.done" && data.item?.type === "function_call")
    ) {
      const { name, arguments: argStr, call_id } = data.item;
      const args = typeof argStr === "string" ? JSON.parse(argStr) : argStr;

      console.log(`🧠 Tool call received: ${name}`, args);

      try {
        // Execute the tool on your backend
        const toolResponse = await fetch("http://localhost:3000/ai-call/tool-run", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, args, callId: call_id }),
        });

        const result = await toolResponse.json();
        const success = toolResponse.ok && result?.success;

        // 1️⃣ Send tool_result message with output details
        dc.send(
          JSON.stringify({
            type: "response.output_item",
            response_id: data.response?.id,
            output: {
              type: "tool_result",
              call_id,
              content: [
                {
                  type: "output_text",
                  text: success
                    ? `✅ ${name} executed successfully:\n${JSON.stringify(result)}`
                    : `❌ ${name} failed:\n${JSON.stringify(result)}`,
                },
              ],
            },
          })
        );

        // 2️⃣ Explicitly mark tool call as "done"
        dc.send(
          JSON.stringify({
            type: "response.output_item.done",
            response_id: data.response?.id,
            call_id,
          })
        );

        console.log(success ? "✅ Tool executed successfully" : "❌ Tool execution failed", result);
      } catch (err: any) {
        console.error("🚨 Tool execution error:", err);

        // 3️⃣ Notify AI of the failure
        dc.send(
          JSON.stringify({
            type: "response.output_item",
            response_id: data.response?.id,
            output: {
              type: "tool_result",
              call_id,
              content: [
                {
                  type: "output_text",
                  text: `❌ ${name} failed with error: ${err.message}`,
                },
              ],
            },
          })
        );

        // Also mark as done (even on failure)
        dc.send(
          JSON.stringify({
            type: "response.output_item.done",
            response_id: data.response?.id,
            call_id,
          })
        );
      }
    }
  } catch (err) {
    console.error("⚠️ Error parsing AI event:", err);
  }
};


      // --- Create and send SDP offer ---
      const offer = await pc.createOffer()
      await pc.setLocalDescription(offer)

      const model = "gpt-4o-realtime-preview"
      const response = await fetch(`https://api.openai.com/v1/realtime?model=${model}`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/sdp",
        },
        body: offer.sdp,
      })

      if (!response.ok) throw new Error(`OpenAI Realtime SDP error: ${response.statusText}`)
      const answerSdp = await response.text()
      await pc.setRemoteDescription({ type: "answer", sdp: answerSdp })

      setConnected(true)
      console.log("🎤 Voice call connected")
    } catch (err) {
      console.error("❌ Error starting call:", err)
      alert("Failed to start AI voice call. Check console for details.")
    } finally {
      setLoading(false)
    }
  }

  // 🔴 End call and clean up
  function endCall() {
    if (pcRef.current) {
      pcRef.current.close()
      pcRef.current = null
    }
    if (dcRef.current) {
      dcRef.current.close()
      dcRef.current = null
    }
    setConnected(false)
    console.log("🔴 Call ended")
  }

  // --- UI ---
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-100 gap-6">
      <h1 className="text-2xl font-bold text-gray-800">AI Voice Call</h1>

      <audio ref={remoteAudioRef} autoPlay controls className="mt-4" />

      {!connected ? (
        <button
          onClick={startCall}
          disabled={loading}
          className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
        >
          {loading ? "Connecting..." : "Start AI Voice Call"}
        </button>
      ) : (
        <button
          onClick={endCall}
          className="px-6 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700"
        >
          End Call
        </button>
      )}
    </div>
  )
}
