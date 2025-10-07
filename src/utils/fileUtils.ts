export const isVoiceMessage = (fileUrl: string): boolean => {
    const audioExtensions = ['.mp3', '.wav', '.m4a', '.ogg', '.aac', '.webm', '.mp4'];
    return audioExtensions.some(ext => fileUrl.toLowerCase().includes(ext));
};

export const isImageMessage = (fileUrl: string): boolean => {
    const imageExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp', '.svg'];
    return imageExtensions.some(ext => fileUrl.toLowerCase().includes(ext));
};

export const getFileType = (fileUrl: string): 'audio' | 'image' | 'other' => {
    if (isVoiceMessage(fileUrl)) return 'audio';
    if (isImageMessage(fileUrl)) return 'image';
    return 'other';
};
