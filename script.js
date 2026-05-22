document.addEventListener('DOMContentLoaded', () => {
    // Referencias al DOM
    const numbersPool = document.getElementById('numbers-pool');
    const dropzones = document.querySelectorAll('.dropzone');
    const checkBtn = document.getElementById('check-btn');
    const nextBtn = document.getElementById('next-btn');
    const messageContainer = document.getElementById('message-container');
    const fullscreenBtn = document.getElementById('fullscreen-btn');
    
    // Referencias de audio
    const soundSuccess = document.getElementById('sound-success');
    const soundError = document.getElementById('sound-error');
    const soundDrop = document.getElementById('sound-drop');
    
    // Estado del juego
    let currentNumbers = []; // [parte1, parte2, todo]
    
    // Utilidad: Barajar array
    function shuffleArray(array) {
        for (let i = array.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [array[i], array[j]] = [array[j], array[i]];
        }
    }

    // Inicializar un nuevo reto
    function initGame() {
        messageContainer.innerHTML = '';
        messageContainer.className = 'message-container';
        checkBtn.classList.remove('hidden');
        nextBtn.classList.add('hidden');
        
        generateNumbers();
        renderNumbers();
        clearDropzones();
    }

    // Generar números apropiados para 1º/2º Primaria (Suma total <= 20)
    function generateNumbers() {
        let part1, part2;
        do {
            part1 = Math.floor(Math.random() * 10) + 1; // 1 al 10
            part2 = Math.floor(Math.random() * 10) + 1; // 1 al 10
        } while (part1 === part2); // Para asegurar 4 ecuaciones diferentes
        
        const whole = part1 + part2;
        currentNumbers = [part1, part2, whole];
    }

    // Estado de selección
    let selectedNumberValue = null;
    let selectedNumberBlock = null;

    // Renderizar los números en la zona superior
    function renderNumbers() {
        numbersPool.innerHTML = '';
        let poolNumbers = [...currentNumbers];
        shuffleArray(poolNumbers); // Para que no salgan siempre ordenados
        
        poolNumbers.forEach(num => {
            const block = document.createElement('div');
            block.className = 'number-block';
            block.textContent = num;
            block.dataset.value = num;
            
            // Usar click para seleccionar
            block.addEventListener('click', handleNumberClick);
            numbersPool.appendChild(block);
        });
        
        // Resetear selección al renderizar
        selectedNumberValue = null;
        selectedNumberBlock = null;
    }

    function clearDropzones() {
        dropzones.forEach(zone => {
            zone.innerHTML = '';
            zone.dataset.currentValue = '';
        });
    }

    // --- Lógica de Selección por Toque ---

    function handleNumberClick(e) {
        const target = e.currentTarget;
        
        // Si tocamos el mismo que ya estaba seleccionado, lo deseleccionamos
        if (selectedNumberBlock === target) {
            target.classList.remove('selected');
            selectedNumberBlock = null;
            selectedNumberValue = null;
            return;
        }

        // Quitar la selección del anterior si lo hubiera
        if (selectedNumberBlock) {
            selectedNumberBlock.classList.remove('selected');
        }

        // Seleccionar el nuevo
        target.classList.add('selected');
        selectedNumberBlock = target;
        selectedNumberValue = target.dataset.value;
    }

    // Configurar listeners para las zonas de drop (se ejecuta una vez al cargar)
    dropzones.forEach(zone => {
        zone.addEventListener('click', () => {
            // Si hay un número seleccionado en la piscina, lo colocamos
            if (selectedNumberValue !== null) {
                zone.innerHTML = ''; // Limpiar previo
                
                const placedBlock = document.createElement('div');
                placedBlock.className = 'number-block';
                placedBlock.textContent = selectedNumberValue;
                placedBlock.dataset.value = selectedNumberValue;
                
                // Si tocamos el bloque colocado, lo quitamos
                placedBlock.addEventListener('click', (ev) => {
                     ev.stopPropagation(); // Evitar que el click llegue a la dropzone
                     zone.innerHTML = '';
                     zone.dataset.currentValue = '';
                     playSound(soundDrop);
                });
                
                zone.appendChild(placedBlock);
                zone.dataset.currentValue = selectedNumberValue;
                playSound(soundDrop);
                
                // Opcional: quitar la selección del bloque origen si queremos obligar a tocar de nuevo
                // Para los niños puede ser útil dejarlo seleccionado para poner el mismo número varias veces
            }
        });
    });


    // --- Lógica de Validación ---
    checkBtn.addEventListener('click', checkAnswers);
    nextBtn.addEventListener('click', initGame);

    function checkAnswers() {
        const rows = document.querySelectorAll('.equation-row');
        let allFilled = true;
        let equations = [];
        let allCorrect = true;

        rows.forEach(row => {
            const zones = row.querySelectorAll('.dropzone');
            const operator = row.querySelector('.operator').textContent.trim();
            
            let values = [];
            zones.forEach(z => {
                if (!z.dataset.currentValue) {
                    allFilled = false;
                } else {
                    values.push(parseInt(z.dataset.currentValue, 10));
                }
            });
            
            if (values.length === 3) {
                const eqStr = `${values[0]} ${operator} ${values[1]} = ${values[2]}`;
                equations.push(eqStr);
                
                // Comprobar si la matemática es correcta
                let isMathCorrect = false;
                if (operator === '+') {
                    isMathCorrect = (values[0] + values[1] === values[2]);
                } else if (operator === '-') {
                    isMathCorrect = (values[0] - values[1] === values[2]);
                }
                
                // Comprobar si los números usados pertenecen a la familia generada
                const sortedExpected = [...currentNumbers].sort((a,b)=>a-b).join(',');
                const sortedGiven = [...values].sort((a,b)=>a-b).join(',');
                
                if (!isMathCorrect || sortedExpected !== sortedGiven) {
                    allCorrect = false;
                }
            }
        });

        if (!allFilled) {
            showMessage("¡Faltan números por colocar!", "error");
            playSound(soundError);
            return;
        }

        // Comprobar que las 4 ecuaciones sean diferentes (ej. no repetir 3+4=7 dos veces)
        const uniqueEquations = new Set(equations);
        if (uniqueEquations.size < 4) {
            showMessage("¡Revisa! Tienes ecuaciones repetidas.", "error");
            playSound(soundError);
            return;
        }

        if (allCorrect) {
            showMessage("¡Excelente trabajo! Eres un genio 🌟", "success");
            playSound(soundSuccess);
            fireConfetti();
            checkBtn.classList.add('hidden');
            nextBtn.classList.remove('hidden');
        } else {
            showMessage("Uy, casi. Revisa los números de nuevo.", "error");
            playSound(soundError);
        }
    }

    function showMessage(text, type) {
        messageContainer.textContent = text;
        messageContainer.className = `message-container message-${type}`;
    }

    function playSound(audioEl) {
        if(!audioEl) return;
        audioEl.currentTime = 0;
        audioEl.play().catch(e => console.log("Auto-play bloqueado por el navegador", e));
    }

    function fireConfetti() {
        const duration = 3000;
        const animationEnd = Date.now() + duration;
        const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 0 };

        function randomInRange(min, max) {
            return Math.random() * (max - min) + min;
        }

        const interval = setInterval(function() {
            const timeLeft = animationEnd - Date.now();

            if (timeLeft <= 0) {
                return clearInterval(interval);
            }

            const particleCount = 50 * (timeLeft / duration);
            confetti(Object.assign({}, defaults, { particleCount,
                origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 }
            }));
            confetti(Object.assign({}, defaults, { particleCount,
                origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 }
            }));
        }, 250);
    }

    // --- Funcionalidad Pantalla Completa ---
    fullscreenBtn.addEventListener('click', () => {
        if (!document.fullscreenElement) {
            document.documentElement.requestFullscreen().catch(err => {
                console.log(`Error al intentar pantalla completa: ${err.message}`);
            });
            fullscreenBtn.innerHTML = '<i class="fa-solid fa-compress"></i>';
        } else {
            document.exitFullscreen();
            fullscreenBtn.innerHTML = '<i class="fa-solid fa-expand"></i>';
        }
    });

    document.addEventListener('fullscreenchange', () => {
         if (!document.fullscreenElement) {
             fullscreenBtn.innerHTML = '<i class="fa-solid fa-expand"></i>';
         }
    });

    // Iniciar juego al cargar
    initGame();
});
