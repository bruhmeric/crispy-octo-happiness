# ScribeAI - AI Subtitle Generator

A modern web application that uses ElevenLabs API to transcribe audio/video files and generate SRT subtitles with speaker detection support.

## Features

- **Audio/Video Transcription**: Upload audio or video files for AI-powered transcription
- **Speaker Detection**: Identify and separate different speakers in the audio
- **Multiple Languages**: Support for 20+ languages with auto-detection
- **SRT Export**: Generate properly formatted SRT subtitle files
- **Real-time Progress**: Track transcription progress with visual feedback
- **Dark Mode**: Beautiful dark-themed UI with modern design

## Tech Stack

- **React 19** - UI framework
- **Vite** - Build tool and dev server
- **TypeScript** - Type safety
- **Tailwind CSS v4** - Styling
- **Radix UI** - Component library
- **ElevenLabs API** - Speech-to-text transcription

## Prerequisites

- Node.js 18+ 
- ElevenLabs API key (get one at https://elevenlabs.io)

## Local Development

1. Install dependencies:
```bash
npm install
```

2. Start the development server:
```bash
npm run dev
```

3. Open http://localhost:5173 in your browser

## Building for Production

```bash
npm run build
```

The built files will be in the `dist` directory.

## Deployment to Vercel

This project is configured for Vercel deployment:

1. Push your code to a Git repository (GitHub, GitLab, or Bitbucket)
2. Import the project in Vercel
3. Vercel will automatically detect the Vite configuration and deploy
4. No environment variables are needed (API key is entered by users in the app)

### Manual Vercel Deployment

If you need to configure manually:
- **Build Command**: `npm run build`
- **Output Directory**: `dist`
- **Framework Preset**: Vite

The `vercel.json` file is already configured with SPA routing support.

## Usage

1. Enter your ElevenLabs API key in the top right corner and click "Save"
2. Upload an audio or video file (drag & drop or click to browse)
3. Configure transcription settings:
   - Language (auto-detect or specific language)
   - Timestamp granularity (word or character level)
   - Speaker detection (optional)
4. Click "Transcribe Media" to start the process
5. View the transcription results and download the SRT file

## Supported File Formats

- Audio: MP3, WAV, M4A, FLAC, OGG, AAC, WMA
- Video: MP4, WebM, AVI, MOV, MKV

## License

Private project
