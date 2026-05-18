# frontend-spec.md

# AI Mock Interview Frontend Specification

## 1. Project Overview

Build a frontend web application for an AI-assisted mock interview system.

The application allows a candidate to enter their name, pass a simple date validation, enter an AI interview room, answer predefined interview questions, and have their audio recorded and uploaded to the backend.

This frontend should focus on producing a working MVP demo first.

---

## 2. Core User Flow

1. Candidate opens the website.
2. Candidate enters their name on the login page.
3. System checks whether today is Sunday.
4. If today is not Sunday:
   - candidate cannot enter the interview room
   - show a message asking the candidate to come back on Sunday
5. If today is Sunday:
   - save candidate name locally
   - request microphone and camera permissions
   - enter interview room
6. AI interviewer starts the interview.
7. AI interviewer asks predefined questions sequentially.
8. Candidate answers verbally.
9. Browser records interview audio.
10. Interview ends after the configured duration.
11. Audio file is uploaded to backend.
12. System shows interview finished state and asks candidate to close the page.

---

## 3. MVP Scope

### Must Have

- Candidate name login
- LocalStorage persistence
- Sunday-only validation
- Microphone permission request
- Camera permission request
- Interview page
- Candidate webcam preview
- AI interviewer avatar area
- Predefined question flow
- Audio recording using browser MediaRecorder
- Interview timer
- End interview flow
- Upload recorded audio to backend
- Error handling for permission/recording/upload failures

### Nice To Have

- Animated AI avatar
- Auto blinking
- Simple nodding animation
- Voice activity detection
- Chunked audio upload
- Better UI polish
- Retry upload mechanism

### Out of Scope for MVP

- Real user account authentication
- Password login
- Admin dashboard
- Real-time speech-to-text on frontend
- Dynamic LLM follow-up questions
- Semantic analysis of candidate answers on frontend
- Production-grade 3D digital human
- Real eye tracking
- Real head-pose-driven avatar control

---

## 4. Recommended Tech Stack

Use the following stack unless the existing project already has a different frontend stack:

- React
- Vite
- TypeScript
- TailwindCSS
- Zustand
- TanStack Query
- Framer Motion
- React Router

Optional avatar-related packages:

- Three.js
- @pixiv/three-vrm
- MediaPipe Face Landmarker

For MVP, do not start with Three.js/VRM unless explicitly required.

---

## 5. Environment Variables

Create a `.env.example` file:

```env
VITE_API_BASE_URL=
VITE_INTERVIEW_DURATION_MINUTES=60
VITE_ENABLE_SUNDAY_CHECK=true
```

The frontend should read backend base URL from:

```ts
import.meta.env.VITE_API_BASE_URL
```

---

## 6. Route Design

### `/`

Login page.

Responsibilities:

- Show candidate name input.
- Validate non-empty name.
- Save name to localStorage.
- Check whether today is Sunday.
- If Sunday check fails, block entry.
- If pass, navigate to `/interview`.

---

### `/interview`

Interview room page.

Responsibilities:

- Load candidate name from localStorage.
- If no candidate name exists, redirect to `/`.
- Request camera and microphone permissions.
- Show candidate webcam preview.
- Show AI interviewer avatar/card.
- Start interview after permissions are granted.
- Start audio recording.
- Show current question.
- Handle question transitions.
- Show timer and recording status.
- End interview when timer expires or manual end button is clicked.
- Upload audio after interview ends.
- Show finished modal.

---

### `/finished`

Optional finished page.

Responsibilities:

- Show interview completion message.
- Ask candidate to close the webpage.

For MVP, this can also be implemented as a modal inside `/interview`.

---

## 7. Login Page Requirements

### UI

Page should include:

- App title
- Short instruction text
- Name input
- Confirm button
- Validation/error message area

### Behavior

When candidate clicks confirm:

1. Trim the name.
2. If name is empty, show error.
3. Save name:

```ts
localStorage.setItem("candidate_name", name)
```

4. If `VITE_ENABLE_SUNDAY_CHECK` is true:
   - Check local browser date.
   - Sunday means `new Date().getDay() === 0`.
5. If not Sunday:
   - Show blocking message.
6. If validation passes:
   - Navigate to `/interview`.

### Suggested Sunday Error Message

```txt
The interview is only available on Sunday. Please come back on Sunday.
```

---

## 8. Permission Flow

The interview room must request:

- microphone
- camera

Use:

```ts
navigator.mediaDevices.getUserMedia({
  audio: true,
  video: true,
})
```

### Success

- Save returned `MediaStream` in a React ref.
- Attach video stream to webcam preview.
- Use audio track for MediaRecorder.

### Failure

Show clear error state:

```txt
Camera and microphone permissions are required to start the interview.
Please allow permissions in your browser settings and try again.
```

Provide a retry button.

---

## 9. Interview Room Layout

Recommended layout:

### Header

- App name
- Candidate name
- Timer
- Recording status

### Main Content

Left side:

- Candidate webcam preview

Center:

- AI interviewer avatar/card
- Current question text
- AI speaking status

Right side:

- Interview progress
- Current question number
- Total questions
- Permission status
- Upload status

### Footer

- End Interview button
- Optional microphone recording indicator

---

## 10. AI Interviewer Behavior

MVP avatar can be a simple 2D visual card.

### Required States

- idle
- speaking
- listening
- finished
- error

### Required Behaviors

When AI is asking a question:

- show speaking state
- optionally animate mouth or pulse effect

When candidate is answering:

- show listening state
- optionally blink or nod occasionally

When interview ends:

- switch avatar to neutral/finished state

### MVP Implementation Recommendation

Use CSS/Framer Motion animations:

- blinking effect
- small breathing movement
- subtle nod animation
- pulsing border while AI is speaking

Do not implement real eye tracking in MVP.

---

## 11. Question Flow

### First Question

The first question should always be:

```txt
Please introduce yourself.
```

### Default Question List

Use a local predefined list for MVP:

```ts
export const interviewQuestions = [
  "Please introduce yourself.",
  "Why are you interested in this role?",
  "Tell me about a challenging project you worked on.",
  "How do you handle pressure or tight deadlines?",
  "What are your strengths?",
  "What is one weakness you are working on?",
  "Describe a time you worked with a team.",
  "Why should we choose you?",
]
```

### Question Transition

MVP strategy:

- AI displays one question.
- AI reads/speaks the question using browser text-to-speech or just displays text.
- Candidate gets fixed answer time per question.
- Move to next question automatically.

Suggested per-question answer time:

```txt
2-3 minutes
```

Alternative:

- Use "Next Question" button for demo reliability.

### Text-to-Speech

Optional but useful for demo:

```ts
window.speechSynthesis.speak(new SpeechSynthesisUtterance(question))
```

If browser TTS is unstable, showing text is acceptable for MVP.

---

## 12. Interview Timer

Default duration:

```txt
60 minutes
```

For demo/testing, allow shorter duration through env variable:

```env
VITE_INTERVIEW_DURATION_MINUTES=5
```

### End Logic

When timer expires:

1. Stop asking new questions.
2. If currently recording, stop MediaRecorder.
3. Stop webcam and microphone tracks.
4. Upload audio.
5. Show finished modal.

### Ending Message

AI interviewer should show:

```txt
Thank you for your time.
```

Then show modal:

```txt
Interview finished. Please close the webpage.
```

---

## 13. Audio Recording

### Use Browser MediaRecorder

Use:

```ts
const recorder = new MediaRecorder(stream)
```

### Recording Lifecycle

- Start recording when interview starts.
- Store chunks in a ref, not React state.
- Stop recording when interview ends.
- Convert chunks into Blob.

Example:

```ts
const audioBlob = new Blob(chunksRef.current, {
  type: "audio/webm",
})
```

### Important Implementation Rules

- Do not store large blobs in Zustand.
- Do not store large blobs in React state.
- Use refs for audio chunks.
- Always clean up tracks on unmount.
- Handle browser compatibility errors.

---

## 14. Audio Upload

### Upload Format

Use `multipart/form-data`.

Fields:

- `file`: recorded audio blob
- `candidateName`: candidate name
- `startedAt`: ISO timestamp
- `endedAt`: ISO timestamp
- `durationSeconds`: interview duration

Example:

```ts
const formData = new FormData()
formData.append("file", audioBlob, "interview-audio.webm")
formData.append("candidateName", candidateName)
formData.append("startedAt", startedAt)
formData.append("endedAt", endedAt)
formData.append("durationSeconds", String(durationSeconds))
```

### API Endpoint Placeholder

Use a frontend service function:

```ts
POST /api/interviews/upload-audio
```

If backend provides a different endpoint, update only the service layer.

### Upload States

- idle
- uploading
- success
- error

### Upload Error Handling

If upload fails:

- show error message
- provide retry button
- keep audio blob in memory while page remains open

---

## 15. Recommended Frontend Folder Structure

```txt
src/
  assets/
  components/
    Avatar/
      AIInterviewerAvatar.tsx
    Interview/
      InterviewHeader.tsx
      InterviewTimer.tsx
      QuestionPanel.tsx
      RecordingIndicator.tsx
      WebcamPreview.tsx
      FinishedModal.tsx
    Layout/
      PageShell.tsx
  hooks/
    useMediaPermissions.ts
    useMediaRecorder.ts
    useInterviewTimer.ts
    useQuestionFlow.ts
  pages/
    LoginPage.tsx
    InterviewPage.tsx
    FinishedPage.tsx
  services/
    apiClient.ts
    interviewApi.ts
  stores/
    interviewStore.ts
  constants/
    questions.ts
  utils/
    date.ts
    media.ts
  App.tsx
  main.tsx
```

---

## 16. Suggested Zustand Store

```ts
type InterviewStatus =
  | "idle"
  | "permission_pending"
  | "ready"
  | "in_progress"
  | "ending"
  | "uploading"
  | "finished"
  | "error"

interface InterviewState {
  candidateName: string | null
  interviewStatus: InterviewStatus
  currentQuestionIndex: number
  startedAt: string | null
  endedAt: string | null
  errorMessage: string | null
  setCandidateName: (name: string) => void
  setInterviewStatus: (status: InterviewStatus) => void
  setCurrentQuestionIndex: (index: number) => void
  setErrorMessage: (message: string | null) => void
  resetInterview: () => void
}
```

---

## 17. API Service Layer

Create `src/services/apiClient.ts`:

```ts
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL

export async function apiFetch(path: string, options?: RequestInit) {
  const response = await fetch(`${API_BASE_URL}${path}`, options)

  if (!response.ok) {
    throw new Error(`API request failed: ${response.status}`)
  }

  return response
}
```

Create `src/services/interviewApi.ts`:

```ts
export async function uploadInterviewAudio(formData: FormData) {
  return apiFetch("/api/interviews/upload-audio", {
    method: "POST",
    body: formData,
  })
}
```

---

## 18. Media Cleanup Requirements

When interview ends or page unmounts:

- stop MediaRecorder if active
- stop all media tracks
- cancel speech synthesis if speaking
- clear timers
- clear intervals
- remove event listeners

Example:

```ts
stream.getTracks().forEach((track) => track.stop())
window.speechSynthesis.cancel()
```

---

## 19. UI Style Direction

Use a clean, modern interview platform style.

Suggested visual style:

- dark or neutral background
- card-based layout
- large AI interviewer panel
- clear timer
- obvious recording indicator
- calm professional color palette
- responsive desktop-first layout

For demo, prioritize clarity over design complexity.

---

## 20. Demo Mode

Add demo-friendly options:

- shorter interview duration via env
- manual "Next Question" button
- manual "End Interview" button
- visible upload status
- visible permission status

These are acceptable and helpful for MVP demonstration.

---

## 21. Future Upgrade: Real Digital Human

Not required for MVP.

Possible future implementation:

- Load VRM model using Three.js and @pixiv/three-vrm.
- Use MediaPipe Face Landmarker to track candidate face.
- Map candidate face position to avatar gaze direction.
- Use Web Audio API to detect candidate speaking.
- Trigger nodding animation based on voice activity.
- Use smooth interpolation for eye/head rotation.
- Add expression presets: neutral, speaking, listening, finished.

Risks:

- high implementation complexity
- unstable browser performance
- avatar behavior can look uncanny if not tuned
- difficult to finish in one-night MVP

---

## 22. Development Phases

### Phase 1: Basic App Skeleton

- Create React/Vite/TypeScript project.
- Add routing.
- Add Tailwind.
- Add LoginPage.
- Add InterviewPage placeholder.

### Phase 2: Login and Date Validation

- Implement candidate name input.
- Save name to localStorage.
- Implement Sunday validation.
- Redirect correctly.

### Phase 3: Media Permissions

- Request camera and microphone.
- Show webcam preview.
- Handle permission denied state.

### Phase 4: Recording

- Implement MediaRecorder hook.
- Start recording when interview starts.
- Stop recording when interview ends.
- Generate audio blob.

### Phase 5: Interview Flow

- Add question list.
- Show current question.
- Add timer.
- Add next question logic.
- Add end interview logic.

### Phase 6: Upload

- Implement API client.
- Upload audio as multipart/form-data.
- Show upload state.
- Add retry on failure.

### Phase 7: UI Polish

- Add avatar animation.
- Add recording indicator.
- Add finished modal.
- Improve layout.

---

## 23. Acceptance Criteria

The MVP is considered complete when:

1. User can enter name and proceed only if Sunday check passes.
2. User can grant camera/microphone permission.
3. Interview page shows webcam preview.
4. AI interviewer displays predefined questions.
5. Audio recording starts when interview starts.
6. Interview can end automatically or manually.
7. Audio blob is generated successfully.
8. Frontend attempts to upload audio to backend.
9. Upload success/failure is visible to user.
10. Finished modal appears after interview ends.
11. Media tracks are cleaned up after ending.
12. No mock backend should be hardcoded beyond endpoint placeholders.
