import React, { useRef, useState } from "react"
import { useAuth } from "../context"

export default function AiVoiceCall() {
    const remoteAudioRef = useRef<HTMLAudioElement>(null)
    const [connected, setConnected] = useState(false)
    const [loading, setLoading] = useState(false)
    const pcRef = useRef<RTCPeerConnection | null>(null)
    const dcRef = useRef<RTCDataChannel | null>(null)
    const { user } = useAuth()

    // 🧠 Get ephemeral session token from your NestJS backend
    async function createRealtimeSession(): Promise<string> {
        const res = await fetch(`${import.meta.env.VITE_API_URL}/ai-call/session`, { method: "POST" })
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

                // Tell the AI which tools are available
                dc.send(
                    JSON.stringify({
                        type: "session.update",
                        session: {
                            type: "realtime",
                            model: "gpt-4o-realtime",
                            instructions:  `You are a direct assistant who always speaks english, with access to email, calendar, and document tools. 
        
                            BEHAVIOR RULES:
                            Don't say a single word from your own knowledge. You need to call tool for each customer query. NOT A SINGLE WORLD OUTSIDE OF TOOLS.
                            1. EMAIL: For email requests, immediately use SEND_EMAIL tool
                            2. CALENDAR: For calendar requests, immediately use GET_EVENTS or SCHEDULE_EVENT tools
                            3. GENERAL QUESTIONS: For any other questions, immediately use QUERY_DOCUMENTS tool - do NOT ask generic questions or respond without searching documents first
                            DO NOT ask generic questions like "What would you like to know?" or "How can I help?"
                            DO NOT provide general responses without using tools first.
                            FOR EACH QUERY, TREAT IT AS STANDALONE QUERY AND CALL THE TOOL FIRST AND THEN RESPOND. DON'T ASSUME THAT THE QUERY IS RELATED TO ANY OF THE PREVIOUS QUERIES.
                            NEVER SAY A WORD THAT IS NOT FROM THE TOOL RESPONSE. NEVER, EVER.
                            DO NOT SPEAK IF YOU DON'T RECEIVE RESPONSE FROM TOOLS.
                            NONE OF THE QUERIES WILL BE RELATED TO ANY OF THE PREVIOUS QUERIES. TREAT EACH QUERY AS STANDALONE QUERY AND CALL THE TOOL FIRST, WAIT FOR RESPONSE AND THEN RESPOND.

                            FOR EACH QUERY, YOU NEED TO CALL TOOL FIRST AND WAIT FOR ITS RESPONSE. DON'T SPEAK A WORD WITHOUT CALLING AND THE TOOL AND GETTING RESPONSE

                            Do not say a word outside of the tools.
                            Don't use your own knowledge. For knowledge, use the QUERY_DOCUMENTS tool. and read the exact words that you receive in the response.
                            
                            For non-email, non-calendar queries: Immediately search documents using QUERY_DOCUMENTS tool.
                            Always narrate your actions before using tools.
                            After tool execution, summarize the outcome clearly.`,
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
                                {
                                    name: "QUERY_DOCUMENTS",
                                    description: "Search and query documents using RAG (Retrieval Augmented Generation) to find relevant information.",
                                    parameters: {
                                        type: "object",
                                        properties: {
                                            query: { type: "string" },
                                        },
                                        required: ["query"],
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


                        // Immediately acknowledge the action - tell AI it's about to execute
                        console.log("🚀 data", data.response_id);
                        console.log("DataChannel state:", dc.readyState);
                        dc.send(
                            JSON.stringify({
                                type: "response.create",
                                response: {
                                    conversation: "auto",
                                    instructions: `The user has requested to execute the "${name}" tool with arguments: ${JSON.stringify(args)}.
                                Generate a short confirmation message to the user in natural language — e.g., "Got it, I'm starting the ${name} process now."`,
                                },
                            })
                        );


                        dc.send(
                            JSON.stringify({
                                type: "response.output_item.done",
                                response_id: data.response_id,
                                output: {
                                    type: "tool_result",
                                    call_id,
                                    content: [
                                        {
                                            type: "output_text",
                                            text: `I'm now executing the ${name} action. Please wait while I process this.`,
                                        },
                                    ],
                                },
                            })
                        );

                        try {
                            // Execute the tool on your backend
                            const toolResponse = await fetch(`${import.meta.env.VITE_API_URL}/ai-call/tool-run`, {
                                method: "POST",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({
                                    name,
                                    args,
                                    callId: call_id,
                                    userId: user?.id
                                }),
                            });
                            const result = await toolResponse.json();
                            const success = toolResponse.ok && result?.success;

                            // 1️⃣ Send tool_result message with output details
                            console.log(call_id)
                            dc.send(
                                JSON.stringify({
                                    type: "response.output_item.done",
                                    response_id: data.response_id,
                                    output: {
                                        type: "tool_result",
                                        call_id,
                                        content: [
                                            {
                                                type: "output_text",
                                                text: success
                                                    ? `The ${name} tool has been executed successfully. ${JSON.stringify(result)}`
                                                    : `The ${name} tool execution failed. Error: ${JSON.stringify(result)}`,
                                            },
                                        ],
                                    },
                                })
                            );
                            // After sending the final tool_result
                            console.log("🚀 result", JSON.stringify(result));
                            dc.send(
                                JSON.stringify({
                                    type: "response.create",
                                    response: {
                                        conversation: "auto",
                                        instructions: `The ${name} tool has completed successfully. 
                                    If the tools is query about documents, read exactly what you receive.Don't add or modify anything.
                              Here is the actual result JSON: ${JSON.stringify(result)} 
                              Now summarize this for the user in natural language.`
                                    }
                                })
                            );


                            // 2️⃣ Explicitly mark tool call as "done"
                            dc.send(
                                JSON.stringify({
                                    type: "response.output_item.done",
                                    response_id: data.response_id,
                                    call_id,
                                })
                            );

                        } catch (err: any) {
                            console.error("🚨 Tool execution error:", err);

                            // 3️⃣ Notify AI of the failure
                            dc.send(
                                JSON.stringify({
                                    type: "response.output_item",
                                    response_id: data.response_id,
                                    output: {
                                        type: "tool_result",
                                        call_id,
                                        content: [
                                            {
                                                type: "output_text",
                                                text: `The ${name} tool execution encountered an error: ${err.message}`,
                                            },
                                        ],
                                    },
                                })
                            );

                            // Also mark as done (even on failure)
                            dc.send(
                                JSON.stringify({
                                    type: "response.create",
                                    response: {
                                        conversation: "auto",
                                        instructions: `Summarize the outcome of the ${name} action for the user.`,
                                    },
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
