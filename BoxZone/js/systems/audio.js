// js/systems/audio.js - SISTEMA DE ÁUDIO
function initAudioPlayers() {
    console.log('Inicializando players de áudio...');
    const players = document.querySelectorAll('.player');
    console.log('Players encontrados:', players.length);
    
    players.forEach((player) => {
        const waveElement = player.querySelector('#wave');
        const btn = player.querySelector('#btn');
        const icon = player.querySelector('#icon');
        const speedBtn = player.querySelector('#speedBtn');
        
        if (!waveElement || !btn || !icon || !speedBtn) {
            console.warn('Elementos do player não encontrados');
            return;
        }

        if (typeof WaveSurfer === 'undefined') {
            console.error('WaveSurfer não carregado');
            return;
        }

        try {
            const wavesurfer = WaveSurfer.create({
                container: waveElement,
                waveColor: '#cfc2fa',
                progressColor: '#a594f0',
                height: 60
            });

            const audioFile = waveElement.getAttribute('data-audio');
            if (!audioFile) {
                console.warn('Arquivo de áudio não especificado');
                return;
            }

            const storageKey = `audioPosition_${audioFile}`;

            const savePosition = () => {
                const currentTime = wavesurfer.getCurrentTime();
                const duration = wavesurfer.getDuration();
                
                if (currentTime > 5 && currentTime < duration - 5) {
                    localStorage.setItem(storageKey, currentTime.toString());
                    console.log(`Posição salva: ${currentTime.toFixed(2)}s`);
                }
            };

            const restorePosition = () => {
                const savedTime = localStorage.getItem(storageKey);
                if (savedTime) {
                    const time = parseFloat(savedTime);
                    wavesurfer.setTime(time);
                    console.log(`Posição restaurada: ${time.toFixed(2)}s`);
                }
            };

            wavesurfer.load(audioFile);

            const speeds = [1, 1.5, 2];
            let currentSpeedIndex = 0;

            btn.addEventListener('click', () => {
                if (wavesurfer.isPlaying()) {
                    wavesurfer.pause();
                    savePosition();
                } else {
                    restorePosition();
                    wavesurfer.play();
                }
            });

            speedBtn.addEventListener('click', () => {
                currentSpeedIndex = (currentSpeedIndex + 1) % speeds.length;
                const speed = speeds[currentSpeedIndex];
                
                wavesurfer.setPlaybackRate(speed);
                speedBtn.textContent = speed + 'x';
            });

            wavesurfer.on('play', () => {
                icon.className = 'fa-solid fa-pause';
            });
            
            wavesurfer.on('pause', () => {
                icon.className = 'fa-solid fa-play';
                savePosition();
            });
            
            wavesurfer.on('finish', () => {
                icon.className = 'fa-solid fa-play';
                localStorage.removeItem(storageKey);
                console.log('Áudio finalizado, posição removida');
            });

            wavesurfer.on('audioprocess', () => {
                if (wavesurfer.isPlaying()) {
                    const currentTime = wavesurfer.getCurrentTime();
                    if (currentTime % 10 < 0.1) {
                        savePosition();
                    }
                }
            });

            window.addEventListener('beforeunload', savePosition);
            window.addEventListener('pagehide', savePosition);

            wavesurfer.on('error', (error) => {
                console.error('Erro no WaveSurfer:', error);
                icon.className = 'fa-solid fa-play';
                DebugSystem.trackError('AUDIO_PLAYER', error);
            });

            console.log('Player de áudio inicializado com sucesso');

        } catch (error) {
            console.error('Erro ao inicializar WaveSurfer:', error);
            DebugSystem.trackError('AUDIO_INIT', error);
        }
    });
}