# NexusHome · Smart Home Automation

NexusHome is an interactive smart-home dashboard that demonstrates room-based device control. Switch lights and appliances on or off, adjust AC temperature, and see each device’s state update in the Virtual Room. You can operate the dashboard with switches, clickable examples, typed commands, or speech input.

**[Try the live demo](https://nexushome-jayaram.vercel.app/)**

The public demo runs entirely in the browser and simulates devices. Changes stay in the current tab and reset on reload.

## Features

- **Room-based controls:** Explore the Living Room, Bedroom, and Kitchen, or add a room with a custom name.
- **Device and climate controls:** Toggle lights, fans, TVs, AC units, and kitchen appliances. Adjust the temperature in rooms with an AC.
- **Virtual Room:** View each device’s On or Off status and toggle it directly. Active lights illuminate the room display.
- **Command interface:** Run an example, type a command, or use the microphone in a browser that supports speech recognition.
- **Activity feed:** See recent device changes and room additions.

| Try this command | What it does |
| --- | --- |
| `Turn on the main light in the living room` | Switches on the living room’s main light |
| `Turn off the fan in the bedroom` | Switches off the bedroom ceiling fan |
| `Set temperature to 24 in the living room` | Sets the living room AC to 24°C |
| `Switch to kitchen` | Opens the kitchen controls |

Microphone input requires browser support for the Web Speech API and permission to use the microphone. If the speech service is unavailable, you can run the same commands by typing them.

## Run the demo locally

You’ll need Node.js and Python 3. Clone the repository, build the static demo, and serve the resulting files.

```sh
git clone https://github.com/jayaram5677/smart-home-automation.git
cd smart-home-automation
node scripts/build-demo.mjs
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Open [localhost:8000](http://localhost:8000).

## How it’s built

| Component | Role |
| --- | --- |
| `templates/index.html` and `static/css/style.css` | Dashboard layout and styles |
| `static/js/room-control.js` | Room navigation, device controls, and Virtual Room state |
| `static/js/voice-control.js` | Typed commands, speech input, and command feedback |
| `static/js/demo-transport.js` | Browser-local simulated device events |
| `scripts/build-demo.mjs` and `vercel.json` | Static build and Vercel deployment configuration |

## Local Flask prototype

The repository also includes the original Python Flask and Socket.IO prototype in `app.py` and `voice_assistant.py`. It uses in-memory state and has no user authentication. The hosted demo uses the browser-local simulator.

```sh
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python app.py
```

Open [localhost:8080](http://127.0.0.1:8080). The launcher tries port 8081 if port 8080 is busy.
