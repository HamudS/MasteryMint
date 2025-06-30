// src/services/audioGenerationService.ts

// Get the specific API key for ElevenLabs from your .env file
const ELEVENLABS_API_KEY = import.meta.env.VITE_ELEVENLABS_API_KEY;

// The voice ID from your example
const VOICE_ID = "JBFqnCBsd6RMkjVDRZzb";

/**
 * Generates audio from text using the ElevenLabs API directly with fetch.
 * @param text The text to convert to speech.
 * @returns A URL representing the generated audio blob.
 */
export async function generateAudioFromText(text: string): Promise<string> {
  if (!ELEVENLABS_API_KEY) {
    throw new Error(
      "VITE_ELEVENLABS_API_KEY is not configured in the .env file."
    );
  }

  // The API endpoint from your example, including the desired output format
  const apiEndpoint = `https://api.elevenlabs.io/v1/text-to-speech/${VOICE_ID}?output_format=mp3_44100_128`;

  try {
    const response = await fetch(apiEndpoint, {
      method: "POST",
      headers: {
        "xi-api-key": ELEVENLABS_API_KEY, // Use the key from your environment variables
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        text: text, // Use the text passed into the function
        model_id: "eleven_multilingual_v2", // The model from your example
      }),
    });

    if (!response.ok) {
      // If the response is not successful, we try to get more details
      const errorData = await response.json(); // ElevenLabs often returns JSON with error details
      throw new Error(
        errorData.detail?.message ||
          "An unknown error occurred with the ElevenLabs API."
      );
    }

    // The API returns the audio data directly as a 'blob'.
    // We don't use .json() here as that would cause an error.
    const audioBlob = await response.blob();

    // Create a temporary URL from the audio blob that can be used in an <audio> tag
    const audioUrl = URL.createObjectURL(audioBlob);
    return audioUrl;
  } catch (error) {
    console.error("Failed to generate audio:", error);
    // Re-throw the error so the UI component can catch it and display a message
    throw error;
  }
}
