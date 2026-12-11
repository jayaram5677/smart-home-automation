# NexusHome Smart Home Automation

NexusHome is a dashboard for trying smart-home controls, including room switching, device toggles, AC temperature settings, voice commands, and an activity feed.

## Browser demo

[Open the live NexusHome demo](https://nexushome-jayaram.vercel.app/)

The demo simulates devices in the current browser tab. Its controls do not connect to physical devices or a cloud backend. Reloading resets the demo. Voice input requires a browser with Web Speech API recognition and microphone access. The browser may use its speech provider to transcribe audio.

Build the demo with Node.js:

```sh
node scripts/build-demo.mjs
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Open http://localhost:8000. For voice control, try “turn on the main light” in the living room or “go to kitchen.” Manual controls, clickable command examples, and typed commands work without microphone access. The voice panel reports recognition errors and lets you retry manually.

## Flask prototype

The original Flask and Socket.IO implementation is included in `app.py` and `voice_assistant.py`. It is a separate local prototype with in-memory state.

```sh
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python app.py
```

Open http://127.0.0.1:8080. The launcher tries port 8081 if port 8080 is busy. The Flask prototype has no user authentication, and some dashboard events are only wired up in the static demo. Its audio upload handler is a placeholder.

The original ZIP remains in the repository for reference.
