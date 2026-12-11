// The public demo keeps its simulated device state inside the current tab.
const demoListeners = new Map();
const demoState = new Map();

function demoDispatch(event, payload) {
    for (const listener of demoListeners.get(event) || []) {
        listener(payload);
    }
}

function io() {
    return {
        on(event, listener) {
            if (!demoListeners.has(event)) demoListeners.set(event, []);
            demoListeners.get(event).push(listener);
            if (event === 'connect') queueMicrotask(listener);
        },
        emit(event, data) {
            const { room, state, temperature } = data;
            const device = data.device_id || data.device || 'ac';
            const label = room.replaceAll('-', ' ') + ' ' + device.replaceAll('-', ' ');
            const key = room + ':' + device;
            const previous = demoState.get(key) || {};

            if (event === 'device_control') {
                if (previous.state === state) return;
                demoState.set(key, { ...previous, state });
                demoDispatch('device_state_changed', { room, device, state });
                demoDispatch('activity_log', {
                    message: label + (state ? ' turned on' : ' turned off'),
                    source: 'manual'
                });
            }

            if (event === 'temperature_control') {
                if (previous.temperature === temperature) return;
                demoState.set(key, { ...previous, temperature });
                demoDispatch('temperature_changed', { room, temperature });
                demoDispatch('activity_log', {
                    message: label + ' set to ' + temperature + '°C',
                    source: 'manual'
                });
            }
        }
    };
}
