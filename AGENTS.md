# AGENTS.md

# Coding Agent Instructions for AI Mock Interview Frontend

## 1. Role

You are implementing the frontend for an AI mock interview web application.

Your priority is to build a working MVP demo first, then improve UI polish.

Follow `frontend-spec.md` strictly.

---

## 2. Project Rules

- Use React + Vite + TypeScript.
- Use TailwindCSS for styling.
- Use React Router for routing.
- Use Zustand for client-side interview state.
- Use TanStack Query only for server-state/API interactions if useful.
- Keep components small and modular.
- Do not implement unnecessary backend logic on frontend.
- Do not modify backend code.
- Do not invent backend APIs beyond a clearly isolated service-layer placeholder.
- Do not hardcode production secrets.
- Do not store large audio/video blobs in React state or Zustand.
- Use refs for browser media streams and recording chunks.
- Always clean up MediaRecorder, media tracks, timers, intervals, and speech synthesis.

---

## 3. MVP Goal

Build a frontend demo with:

1. Candidate name login.
2. Sunday-only access validation.
3. Camera/microphone permission flow.
4. Interview room page.
5. Candidate webcam preview.
6. AI interviewer avatar/card.
7. Predefined interview question flow.
8. Audio recording through MediaRecorder.
9. Interview timer.
10. Audio upload through multipart/form-data.
11. Finished modal.

Do not over-engineer the first version.

---

## 4. Out of Scope

Do not implement these unless explicitly requested:

- Real authentication with password.
- Admin dashboard.
- Real-time speech-to-text.
- LLM-based dynamic follow-up questions.
- Full 3D digital human.
- Eye tracking.
- Face tracking.
- Video recording unless specifically requested.
- Complex analytics.

---

## 5. Coding Style

- Prefer clear readable code over clever abstractions.
- Use TypeScript types for important state and API payloads.
- Avoid `any` unless absolutely necessary.
- Use descriptive names.
- Extract reusable logic into hooks.
- Use service files for API calls.
- Avoid putting complex browser media logic directly inside page components.
- Keep page components mostly orchestration-focused.

---

## 6. Recommended File Structure

Use this structure unless the project already has an established structure:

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

## 7. Environment Variables

Create `.env.example`:

```env
VITE_API_BASE_URL=
VITE_INTERVIEW_DURATION_MINUTES=60
VITE_ENABLE_SUNDAY_CHECK=true
```

Use environment variables instead of hardcoded backend URLs.

---

## 8. Routing Requirements

Required routes:

- `/` -> LoginPage
- `/interview` -> InterviewPage
- `/finished` -> FinishedPage, optional

If candidate name does not exist in localStorage, `/interview` should redirect to `/`.

---

## 9. Login Requirements

Implement:

- name input
- empty input validation
- localStorage save
- Sunday check
- error message if not Sunday
- navigation to interview if valid

Use:

```ts
new Date().getDay() === 0
```

for Sunday validation.

Allow disabling this check through:

```env
VITE_ENABLE_SUNDAY_CHECK=false
```

This is useful for local demo testing.

---

## 10. Media Permission Requirements

Use:

```ts
navigator.mediaDevices.getUserMedia({
  audio: true,
  video: true,
})
```

Handle:

- permission granted
- permission denied
- browser not supported
- no camera/microphone available

Do not start interview until permissions are granted.

---

## 11. MediaRecorder Requirements

Use browser `MediaRecorder`.

Rules:

- store chunks in `useRef<Blob[]>([])`
- do not store chunks in state
- create Blob when recording stops
- support upload after recording ends
- clean up recorder on unmount

Audio MIME type:

Prefer:

```ts
audio/webm
```

but check support:

```ts
MediaRecorder.isTypeSupported("audio/webm")
```

Fallback to browser default if unsupported.

---

## 12. Upload Requirements

Upload through service function only.

Do not call `fetch` directly from components unless necessary.

Use:

```ts
multipart/form-data
```

Fields:

- `file`
- `candidateName`
- `startedAt`
- `endedAt`
- `durationSeconds`

Placeholder endpoint:

```txt
POST /api/interviews/upload-audio
```

If the backend API differs, update only:

```txt
src/services/interviewApi.ts
```

---

## 13. Interview Question Flow

Use predefined local questions for MVP.

The first question must be:

```txt
Please introduce yourself.
```

Question list should live in:

```txt
src/constants/questions.ts
```

Provide both:

- automatic next-question timing
- manual next-question button for demo reliability

Manual button can be hidden or styled as secondary.

---

## 14. Interview Timer

Default duration:

```txt
60 minutes
```

Use env override for demos:

```env
VITE_INTERVIEW_DURATION_MINUTES=5
```

When timer ends:

1. stop question flow
2. stop recording
3. stop camera/microphone tracks
4. upload audio
5. show finished modal

---

## 15. Avatar Requirements

For MVP, implement a lightweight avatar/card.

Required visual states:

- idle
- speaking
- listening
- finished
- error

Implement simple animations with TailwindCSS or Framer Motion:

- blink
- subtle breathing
- pulse while speaking
- nod while listening

Do not implement real 3D avatar or eye tracking in MVP.

---

## 16. Speech Synthesis

Optional.

If implemented:

- use browser `window.speechSynthesis`
- cancel speech synthesis on unmount
- do not block core flow if TTS fails

Question text display is required even if TTS is used.

---

## 17. Error Handling

Handle and display errors for:

- empty name
- not Sunday
- camera/microphone permission denied
- MediaRecorder unsupported
- recording start failure
- upload failure

Keep messages clear and user-friendly.

---

## 18. Cleanup Requirements

On interview end or component unmount:

- stop all media tracks
- stop MediaRecorder if recording
- clear timers
- clear intervals
- cancel speech synthesis
- avoid memory leaks

This is mandatory.

---

## 19. Demo-Friendly Requirements

Include:

- manual "End Interview" button
- manual "Next Question" button
- visible recording status
- visible upload status
- visible timer
- visible candidate name

The demo must be easy to verify.

---

## 20. Implementation Order

Implement in this order:

1. Project setup
2. Routes
3. LoginPage
4. Date validation utility
5. InterviewPage layout
6. Media permission hook
7. Webcam preview
8. MediaRecorder hook
9. Question flow hook
10. Timer hook
11. Upload service
12. Finished modal
13. Avatar polish
14. Error states
15. Final cleanup pass

---

## 21. Acceptance Checklist

Before finishing, verify:

- App starts without TypeScript errors.
- Login page works.
- Sunday check can be disabled in env for demo.
- Candidate name persists in localStorage.
- Interview route redirects if no candidate name exists.
- Camera/microphone permissions are requested.
- Webcam preview appears after permission granted.
- Recording starts when interview starts.
- Recording stops when interview ends.
- Audio blob is generated.
- Upload function is called with FormData.
- Finished modal appears.
- Media tracks stop after ending.
- No large Blob data is stored in React state or Zustand.
- No backend code is modified.
- UI is usable for a live demo.
