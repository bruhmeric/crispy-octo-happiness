export interface SrtWord {
  text: string;
  start: number;
  end: number;
  type: 'word' | 'spacing' | 'audio_event';
  speaker_id?: string;
}

function toSrtTime(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  const ms = Math.round((seconds % 1) * 1000);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')},${String(ms).padStart(3, '0')}`;
}

export function generateSrt(words: SrtWord[], diarize: boolean): string {
  let srtContent = '';
  let blockIndex = 1;
  let currentBlockWords: SrtWord[] = [];
  let currentSpeaker = '';

  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    if (word.type !== 'word') continue;

    currentBlockWords.push(word);

    const isSentenceEnd = /[\.\!\?]$/.test(word.text);
    const nextWord = words.slice(i + 1).find(w => w.type === 'word');
    const speakerChanged = diarize && nextWord && nextWord.speaker_id !== word.speaker_id;
    const blockTooLong = currentBlockWords.length >= 10;

    if (isSentenceEnd || speakerChanged || blockTooLong || i === words.length - 1) {
      if (currentBlockWords.length === 0) continue;

      const startTime = currentBlockWords[0].start;
      const endTime = currentBlockWords[currentBlockWords.length - 1].end;
      
      srtContent += `${blockIndex}\n`;
      srtContent += `${toSrtTime(startTime)} --> ${toSrtTime(endTime)}\n`;
      
      let textLine = '';
      if (diarize && currentBlockWords[0].speaker_id) {
        textLine += `[${currentBlockWords[0].speaker_id}] `;
      }
      textLine += currentBlockWords.map(w => w.text).join(' ').replace(/\s+/g, ' ').trim();
      
      srtContent += `${textLine}\n\n`;
      
      blockIndex++;
      currentBlockWords = [];
    }
  }

  return srtContent.trim();
}
