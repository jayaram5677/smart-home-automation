class VoiceControl {
    constructor(rooms) {
        this.rooms = rooms;
        this.panel = document.querySelector('.voice-control-section');
        this.status = document.querySelector('#voiceStatus');
        this.start = document.querySelector('#startVoice');
        this.stop = document.querySelector('#stopVoice');
        this.history = document.querySelector('#commandHistory');
        this.listening = false;

        const recognitionType = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (recognitionType) {
            this.recognition = new recognitionType();
            this.recognition.lang = 'en-US';
            this.recognition.onstart = () => this.setStatus('Listening… Speak one command.');
            this.recognition.onend = () => {
                if (this.listening && !this.hasResult) this.setStatus('Listening ended. Try again or type a command.');
                this.setListening(false);
            };
            this.recognition.onerror = event => {
                const errors = {
                    network: 'Speech recognition service is unavailable. You can type a command below.',
                    'not-allowed': 'Microphone permission was denied. Allow access in your browser or type a command.',
                    'audio-capture': 'No microphone input is available. You can type a command below.',
                    'no-speech': 'No speech detected. Try again or type a command.'
                };
                if (event.error !== 'aborted') this.setStatus(errors[event.error] || 'Speech recognition failed. You can type a command.');
                this.setListening(false);
            };
            this.recognition.onresult = event => {
                this.hasResult = true;
                this.runCommand(event.results[0][0].transcript);
            };
        } else {
            this.setStatus('This browser does not support speech recognition. You can type a command.');
        }
        this.setListening(false);
        document.querySelector('#voiceControlBtn').addEventListener('click', () => {
            if (this.panel.classList.toggle('show')) document.querySelector('#typedCommand').focus();
            else this.stopListening();
        });
        document.querySelector('.close-voice-control').addEventListener('click', () => {
            this.stopListening();
            this.panel.classList.remove('show');
            document.querySelector('#voiceControlBtn').focus();
        });
        this.start.addEventListener('click', () => this.startListening());
        this.stop.addEventListener('click', () => this.stopListening());
        document.querySelector('#commandForm').addEventListener('submit', event => {
            event.preventDefault();
            const input = event.target.elements.command;
            if (input.value.trim()) this.runCommand(input.value);
            input.value = '';
        });
        for (const button of document.querySelectorAll('[data-command]')) {
            button.addEventListener('click', () => {
                this.panel.classList.add('show');
                this.runCommand(button.dataset.command);
            });
        }
    }

    setStatus(message) {
        this.status.textContent = message;
    }

    setListening(listening) {
        this.listening = listening;
        this.start.disabled = listening || !this.recognition;
        this.stop.disabled = !listening;
    }

    startListening() {
        this.hasResult = false;
        try {
            this.recognition.start();
            this.setListening(true);
            this.setStatus('Starting microphone…');
        } catch {
            this.setStatus('The microphone could not start. Try again or type a command.');
        }
    }

    stopListening() {
        if (!this.listening) return;
        this.setListening(false);
        this.recognition.abort();
        this.setStatus('Listening stopped.');
    }

    runCommand(input) {
        const response = this.processCommand(input.trim().toLowerCase().replace(/[.!?]+$/, ''));
        this.setStatus(response);
        const item = document.createElement('p');
        item.textContent = input.trim() + ' — ' + response;
        this.history.prepend(item);
        if (this.history.children.length > 6) this.history.lastElementChild.remove();
    }

    findRoom(name) {
        const key = name.trim().replace(/^the /, '');
        return Array.from(this.rooms.navigation.querySelectorAll('button')).find(button =>
            button.textContent.toLowerCase() === key || button.dataset.room === key)?.dataset.room;
    }

    processCommand(command) {
        const navigation = command.match(/^(?:switch to|go to) (.+)$/);
        if (navigation) {
            const room = this.findRoom(navigation[1]);
            return this.rooms.switchRoom(room) ? 'Switched to ' + this.rooms.roomButton(room).textContent + '.' : 'Room not found.';
        }

        const [, action, requestedRoom] = command.match(/^(.+?)(?: in (.+))?$/) || [];
        const room = requestedRoom ? this.findRoom(requestedRoom) : this.rooms.currentRoom;
        if (!room) return 'Room not found.';
        const cards = this.rooms.cards(room);
        if (/^(help|show help|what can you do)$/.test(action)) {
            return 'Try “turn on the main light,” “switch to bedroom,” or “set temperature to 24.”';
        }
        if (action === 'list devices') return cards.map(card => this.rooms.deviceName(card)).join(', ');

        const temperature = action.match(/^set (?:the )?(?:temperature|temp) to (\d+)(?:\s*(?:degrees?(?: celsius)?|°c?))?$/);
        if (temperature) {
            const value = Number(temperature[1]);
            const device = cards.find(card => card.querySelector('.temperature-slider'));
            if (!device) return 'This room has no temperature control.';
            if (value < 16 || value > 30) return 'Choose a temperature from 16°C to 30°C.';
            this.rooms.setTemperature(device, value);
            return 'Temperature set to ' + value + '°C.';
        }

        const power = action.match(/^turn (on|off) (?:the )?(.+)$/);
        if (!power) return 'Command not recognized. Try “show help.”';
        const state = power[1] === 'on';
        const name = power[2];
        const matches = cards.filter(card => {
            if (!card.querySelector('.toggle-input')) return false;
            const id = this.rooms.deviceId(card);
            if (name === 'lights') return /light|lamp/.test(id);
            if (name === 'fan') return id.endsWith('fan');
            if (name === 'fridge') return id === 'refrigerator';
            return name === id.replaceAll('-', ' ') || name === this.rooms.deviceName(card).toLowerCase();
        });
        if (!matches.length) return 'Device not found in ' + this.rooms.roomButton(room).textContent + '.';
        for (const card of matches) this.rooms.setPower(card, state);
        return matches.map(card => this.rooms.deviceName(card)).join(', ') + (state ? ' on.' : ' off.');
    }
}

document.addEventListener('DOMContentLoaded', () => {
    new VoiceControl(new RoomControl(io()));
});
