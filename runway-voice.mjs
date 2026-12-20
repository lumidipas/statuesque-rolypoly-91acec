export const presetVoices = ['Maya','Arjun','Serene','Bernard','Mabel','Leslie','Eleanor','Elias','Sandra','Martin','Noah','James','Rina','Claudia'];
export async function generateSpeech(text, voice) {
  if (!process.env.RUNWAYML_API_SECRET) throw new Error('Runway no está configurado.');
  if (typeof text !== 'string' || !text.trim() || text.length > 3000 || !presetVoices.includes(voice)) {
    throw new Error('Texto o voz no válidos.');
  }
  const { default: RunwayML } = await import('@runwayml/sdk');
  const client = new RunwayML();
  const task = await client.textToSpeech.create({
    model: 'eleven_v3', promptText: text,
    voice: { type: 'runway-preset', presetId: voice }
  }).waitForTaskOutput();
  if (!task.output?.[0]) throw new Error('Runway no devolvió audio.');
  return { audioUrl: task.output[0] };
}
