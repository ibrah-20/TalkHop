# TalkHop - Anonymous Video Chat

A modern, anonymous video and text chat application built with Next.js 15, Node.js, Socket.IO, and WebRTC.

## Project Structure

*   `/frontend`: Next.js 15 application using App Router and Tailwind CSS.
*   `/backend`: Node.js Express server using Socket.IO for WebRTC signaling.

## Local Development Setup

### 1. Start the Backend
```bash
cd backend
npm install
npm run dev
```
The backend signaling server will run on `http://localhost:3001`.

### 2. Start the Frontend
Open a new terminal window:
```bash
cd frontend
npm install
npm run dev
```
The frontend will run on `http://localhost:3000`.

### 3. Test the App
Open `http://localhost:3000` in two separate browser windows (or one normal and one incognito window) to simulate two different users. Ensure you grant camera and microphone permissions when prompted.

## Environment Variables

### Frontend (`frontend/.env.local`)
Create a `.env.local` file in the `frontend` directory:
```env
# URL of your backend Socket.IO server
NEXT_PUBLIC_SOCKET_URL=http://localhost:3001
```

### Backend (`backend/.env`)
Create a `.env` file in the `backend` directory (optional):
```env
PORT=3001
```

## Deployment
Please see the `DEPLOYMENT.md` file in the artifacts directory for instructions on deploying to Vercel and Railway.
