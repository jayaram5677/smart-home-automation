class RoomControl {
    constructor(socket) {
        this.socket = socket;
        this.navigation = document.querySelector('.room-navigation');
        this.devicesSection = document.querySelector('.devices-section');
        this.virtualRoom = document.querySelector('.virtual-room');
        this.icons = this.virtualRoom.querySelector('.device-icons');
        this.dialog = document.querySelector('#addRoomModal');
        this.form = document.querySelector('#addRoomForm');
        this.activity = document.querySelector('#activityFeed');
        this.nextRoomId = 1;

        this.navigation.addEventListener('click', event => {
            const button = event.target.closest('.room-nav-btn');
            if (button) this.switchRoom(button.dataset.room);
        });
        this.devicesSection.addEventListener('change', event => {
            if (!event.target.matches('.toggle-input')) return;
            this.setPower(event.target.closest('.device-card, .device'), event.target.checked);
        });
        this.devicesSection.addEventListener('input', event => {
            if (!event.target.matches('.temperature-slider')) return;
            this.setTemperature(event.target.closest('.device-card, .device'), Number(event.target.value));
        });
        document.querySelector('#addRoomBtn').addEventListener('click', () => {
            this.dialog.classList.add('active');
            this.form.elements.roomName.focus();
        });
        this.dialog.addEventListener('click', event => {
            if (event.target === this.dialog || event.target.closest('.close-modal')) this.closeDialog();
        });
        this.dialog.addEventListener('keydown', event => {
            if (event.key === 'Escape') this.closeDialog();
        });
        this.form.addEventListener('submit', event => {
            event.preventDefault();
            this.addRoom();
        });
        this.form.elements.roomName.addEventListener('input', event => event.target.setCustomValidity(''));

        socket.on('device_update', data => {
            const device = this.cards(data.room).find(card =>
                this.deviceId(card) === data.device || data.room + '-' + this.deviceId(card) === data.device);
            if (!device) return;
            if (data.type === 'temperature') this.setTemperature(device, data.value, false);
            else this.setPower(device, data.value, false);
        });
        socket.on('activity_log', entry => this.addActivity(entry.message));
        this.switchRoom('living-room');
    }

    roomButton(room) {
        return Array.from(this.navigation.querySelectorAll('button')).find(button => button.dataset.room === room);
    }

    cards(room = this.currentRoom) {
        const section = this.devicesSection.querySelector(`.room-devices[data-room="${room}"]`);
        return section ? Array.from(section.querySelectorAll('.device-card, .device')) : [];
    }

    deviceId(card) {
        return card.dataset.deviceId || card.dataset.device;
    }

    deviceName(card) {
        return card.querySelector('h4').textContent;
    }

    switchRoom(room) {
        const selected = this.roomButton(room);
        if (!selected) return false;
        this.currentRoom = room;
        for (const section of this.devicesSection.querySelectorAll('.room-devices')) {
            section.style.display = section.dataset.room === room ? 'grid' : 'none';
        }
        for (const button of this.navigation.querySelectorAll('button')) {
            button.classList.toggle('active', button === selected);
            button.setAttribute('aria-pressed', String(button === selected));
        }
        this.virtualRoom.dataset.currentRoom = room;
        this.virtualRoom.querySelector('.room-name').textContent = selected.textContent;
        this.virtualRoom.querySelector('.room-icon i').className = 'fas ' + (selected.dataset.icon || 'fa-house');
        this.renderIcons();
        return true;
    }

    renderIcons() {
        this.icons.replaceChildren();
        for (const card of this.cards()) {
            const toggle = card.querySelector('.toggle-input');
            if (!toggle) continue;
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'device-icon';
            const id = this.deviceId(card);
            button.dataset.device = id;
            button.dataset.type = /light|lamp/.test(id) ? 'light' : id.endsWith('fan') ? 'fan' : id;
            button.ariaLabel = this.deviceName(card);
            const name = document.createElement('span');
            name.textContent = this.deviceName(card);
            const status = document.createElement('span');
            status.className = 'device-power-status';
            button.append(card.querySelector('.device-icon > :first-child').cloneNode(true), name, status);
            this.updateVirtualPower(button, toggle.checked);
            button.addEventListener('click', () => this.setPower(card, !toggle.checked));
            this.icons.append(button);
        }
        this.updateRoomLighting();
    }

    updateVirtualPower(button, state) {
        button.classList.toggle('active', state);
        button.setAttribute('aria-pressed', String(state));
        button.querySelector('.device-power-status').textContent = state ? 'On' : 'Off';
    }

    updateRoomLighting() {
        this.virtualRoom.classList.toggle('lights-on', Boolean(this.icons.querySelector('[data-type=light].active')));
    }

    setPower(card, state, send = true) {
        const toggle = card.querySelector('.toggle-input');
        if (!toggle) return;
        toggle.checked = state;
        card.classList.toggle('active', state);
        const room = card.closest('.room-devices').dataset.room;
        if (room === this.currentRoom) {
            const icon = Array.from(this.icons.children).find(button => button.dataset.device === this.deviceId(card));
            if (icon) {
                this.updateVirtualPower(icon, state);
                this.updateRoomLighting();
            }
        }
        this.refreshPowerCommands();
        if (send) this.socket.emit('device_control', { room, device: this.deviceId(card), state });
    }

    refreshPowerCommands() {
        for (const button of document.querySelectorAll('[data-power-room]')) {
            const ids = button.dataset.powerDevices.split(' ');
            const cards = this.cards(button.dataset.powerRoom).filter(card => ids.includes(this.deviceId(card)));
            const allOn = cards.length > 0 && cards.every(card => card.querySelector('.toggle-input').checked);
            const command = button.dataset.command.replace(/^Turn (on|off)/, allOn ? 'Turn off' : 'Turn on');
            button.dataset.command = command;
            button.textContent = command;
        }
    }

    setTemperature(card, temperature, send = true) {
        card.querySelector('.temperature-slider').value = temperature;
        card.querySelector('.temperature-text').textContent = temperature + '°C';
        if (send) this.socket.emit('temperature_control', {
            room: card.closest('.room-devices').dataset.room,
            device: this.deviceId(card),
            temperature
        });
    }

    closeDialog() {
        this.dialog.classList.remove('active');
        this.form.reset();
        this.form.elements.roomName.setCustomValidity('');
        document.querySelector('#addRoomBtn').focus();
    }

    addRoom() {
        const input = this.form.elements.roomName;
        const name = input.value.trim();
        const duplicate = Array.from(this.navigation.querySelectorAll('button')).some(
            button => button.textContent.trim().toLowerCase() === name.toLowerCase()
        );
        if (!name || duplicate) {
            input.setCustomValidity(duplicate ? 'A room with this name already exists.' : 'Enter a room name.');
            input.reportValidity();
            return;
        }
        const room = 'custom-' + this.nextRoomId++;
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'room-nav-btn';
        button.dataset.room = room;
        button.textContent = name;
        this.navigation.append(button);

        const section = document.querySelector('#customRoomTemplate').content.firstElementChild.cloneNode(true);
        section.dataset.room = room;
        this.devicesSection.append(section);
        this.addActivity('Added room ' + name);
        this.closeDialog();
        this.switchRoom(room);
        button.focus();
    }

    addActivity(message) {
        const item = document.createElement('li');
        item.textContent = message;
        this.activity.prepend(item);
        if (this.activity.children.length > 8) this.activity.lastElementChild.remove();
    }
}
