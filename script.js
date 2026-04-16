document.addEventListener('DOMContentLoaded', () => {
    const participantInput = document.getElementById('participant-count');
    const setBoardBtn = document.getElementById('set-board');
    const playBtn = document.getElementById('play-btn');
    const resetBtn = document.getElementById('reset-btn');
    const configPanel = document.getElementById('config-panel');
    const gameContainer = document.getElementById('game-container');
    const placeholder = document.getElementById('placeholder');
    const startInputs = document.getElementById('start-inputs');
    const endInputs = document.getElementById('end-inputs');
    const ladderSvg = document.getElementById('ladder-svg');

    let count = 0;
    let rungs = []; 
    let itemWidth = 180;
    let inputWidth = 140;
    const ladderHeight = 400;

    const PLAYER_COLORS = [
        '#FFADAD', '#FFD6A5', '#FDFFB6', '#CAFFBF', '#9BF6FF', 
        '#A0C4FF', '#BDB2FF', '#FFBCFE', '#FF9AA2', '#C7CEEA',
        '#FFC8A2', '#FAD4D8', '#B4F8C8', '#A0E7E5', '#FFAEBC',
        '#D4F0F0', '#8DDFCB', '#82A0D8', '#EDB7ED', '#C3ACD0'
    ];

    setBoardBtn.addEventListener('click', () => {
        const val = parseInt(participantInput.value);
        if (val >= 2 && val <= 20) {
            count = val;
            initBoard();
        } else {
            alert('Please select between 2 and 20 participants.');
        }
    });

    playBtn.addEventListener('click', startPlay);
    resetBtn.addEventListener('click', initBoard);

    function initBoard() {
        placeholder.classList.add('hidden');
        gameContainer.classList.remove('hidden');
        
        // Dynamic sizing: Narrower gap for more participants
        itemWidth = Math.max(80, 200 - (count - 2) * 6.5);
        inputWidth = Math.min(140, itemWidth * 0.8);

        // Reset state
        startInputs.innerHTML = '';
        endInputs.innerHTML = '';
        ladderSvg.innerHTML = '';
        rungs = [];

        const totalWidth = count * itemWidth;
        ladderSvg.setAttribute('width', totalWidth);
        ladderSvg.style.width = totalWidth + 'px';
        ladderSvg.setAttribute('viewBox', `0 0 ${totalWidth} ${ladderHeight}`);

        // 1. Create Inputs
        for (let i = 0; i < count; i++) {
            const startWrapper = document.createElement('div');
            startWrapper.style.width = `${itemWidth}px`;
            startWrapper.className = 'flex justify-center';
            
            const startIn = document.createElement('input');
            startIn.className = 'ghost-input';
            startIn.style.width = `${inputWidth}px`;
            startIn.style.fontSize = inputWidth < 100 ? '12px' : '14px';
            startIn.style.padding = inputWidth < 100 ? '8px' : '12px 16px';
            startIn.placeholder = `P${i + 1}`;
            startIn.value = `Player ${i+1}`;
            startIn.id = `start-${i}`;
            startWrapper.appendChild(startIn);
            startInputs.appendChild(startWrapper);

            const endWrapper = document.createElement('div');
            endWrapper.style.width = `${itemWidth}px`;
            endWrapper.className = 'flex justify-center';

            const endIn = document.createElement('input');
            endIn.className = 'ghost-input';
            endIn.style.width = `${inputWidth}px`;
            endIn.style.fontSize = inputWidth < 100 ? '12px' : '14px';
            endIn.style.padding = inputWidth < 100 ? '8px' : '12px 16px';
            endIn.placeholder = 'Res';
            endIn.id = `end-${i}`;
            endWrapper.appendChild(endIn);
            endInputs.appendChild(endWrapper);
        }

        // 2. Draw Vertical Lines
        for (let i = 0; i < count; i++) {
            const x = (i + 0.5) * itemWidth;
            const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
            line.setAttribute('x1', x);
            line.setAttribute('y1', 0);
            line.setAttribute('x2', x);
            line.setAttribute('y2', ladderHeight);
            line.setAttribute('class', 'ladder-line');
            ladderSvg.appendChild(line);
        }

        // 3. Generate Random Rungs
        for (let i = 0; i < count - 1; i++) {
            const numRungs = Math.floor(Math.random() * 3) + 3;
            for (let j = 0; j < numRungs; j++) {
                let y;
                let overlap = true;
                let attempts = 0;
                while (overlap && attempts < 100) {
                    attempts++;
                    y = Math.floor(Math.random() * (ladderHeight - 80)) + 40;
                    overlap = rungs.some(r => 
                        (r.lineIndex === i || r.lineIndex === i - 1 || r.lineIndex === i + 1) && 
                        Math.abs(r.y - y) < 20 
                    );
                }
                const x1 = (i + 0.5) * itemWidth;
                const x2 = (i + 1.5) * itemWidth;
                rungs.push({ x1, x2, y, lineIndex: i });
            }
        }

        rungs.sort((a, b) => a.y - b.y);

        rungs.forEach(rung => {
            const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
            line.setAttribute('x1', rung.x1);
            line.setAttribute('y1', rung.y);
            line.setAttribute('x2', rung.x2);
            line.setAttribute('y2', rung.y);
            line.setAttribute('class', 'ladder-rung');
            ladderSvg.appendChild(line);
        });

        playBtn.disabled = false;
        playBtn.style.opacity = '1';
    }

    function calculatePath(startIndex) {
        let currentLine = startIndex;
        let currentY = 0;
        const pathPoints = [[(startIndex + 0.5) * itemWidth, 0]];

        while (currentY < ladderHeight) {
            const relevantRungs = rungs.filter(r => 
                (r.lineIndex === currentLine || r.lineIndex === currentLine - 1) && r.y > currentY
            ).sort((a, b) => a.y - b.y);

            if (relevantRungs.length > 0) {
                const nextRung = relevantRungs[0];
                const nextY = nextRung.y;
                
                pathPoints.push([(currentLine + 0.5) * itemWidth, nextY]);
                
                if (nextRung.lineIndex === currentLine) {
                    currentLine++;
                } else {
                    currentLine--;
                }
                pathPoints.push([(currentLine + 0.5) * itemWidth, nextY]);
                currentY = nextY;
            } else {
                pathPoints.push([(currentLine + 0.5) * itemWidth, ladderHeight]);
                currentY = ladderHeight;
            }
        }
        return { pathPoints, finalIndex: currentLine };
    }

    async function startPlay() {
        playBtn.disabled = true;
        playBtn.style.opacity = '0.5';

        for (let i = 0; i < count; i++) {
            const { pathPoints, finalIndex } = calculatePath(i);
            animatePath(i, pathPoints, PLAYER_COLORS[i % PLAYER_COLORS.length], finalIndex);
            
            if (i < count - 1) {
                await new Promise(resolve => setTimeout(resolve, 2000));
            }
        }
    }

    function animatePath(index, points, color, finalIndex) {
        return new Promise(resolve => {
            const svgPath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
            let d = `M ${points[0][0]} ${points[0][1]}`;
            for (let i = 1; i < points.length; i++) {
                d += ` L ${points[i][0]} ${points[i][1]}`;
            }
            svgPath.setAttribute('d', d);
            svgPath.setAttribute('stroke', color);
            svgPath.setAttribute('class', 'path-trace');
            svgPath.style.filter = `drop-shadow(0 0 6px ${color}80)`;
            ladderSvg.appendChild(svgPath);

            const length = svgPath.getTotalLength();
            svgPath.style.strokeDasharray = length;
            svgPath.style.strokeDashoffset = length;

            const marker = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
            marker.setAttribute('r', '8');
            marker.setAttribute('fill', color);
            marker.setAttribute('class', 'player-marker');
            ladderSvg.appendChild(marker);

            let start = null;
            const duration = 2500;

            function step(timestamp) {
                if (!start) start = timestamp;
                const progress = Math.min((timestamp - start) / duration, 1);
                
                svgPath.style.strokeDashoffset = length * (1 - progress);
                
                const point = svgPath.getPointAtLength(length * progress);
                marker.setAttribute('cx', point.x);
                marker.setAttribute('cy', point.y);

                if (progress < 1) {
                    window.requestAnimationFrame(step);
                } else {
                    highlightResult(finalIndex, color);
                    resolve();
                }
            }
            window.requestAnimationFrame(step);
        });
    }

    function highlightResult(endIndex, color) {
        const endInput = document.getElementById(`end-${endIndex}`);
        if (endInput) {
            endInput.style.borderColor = color;
            endInput.style.backgroundColor = color + '15';
            endInput.style.transform = 'scale(1.1)';
            setTimeout(() => {
                endInput.style.transform = 'scale(1)';
            }, 300);
        }
    }

    // Drag to scroll functionality
    const slider = document.getElementById('ladder-viewport');
    let isDown = false;
    let startX;
    let scrollLeft;

    slider.addEventListener('mousedown', (e) => {
        if (e.target.tagName.toLowerCase() === 'input') return;
        isDown = true;
        slider.style.cursor = 'grabbing';
        slider.style.userSelect = 'none';
        startX = e.pageX - slider.offsetLeft;
        scrollLeft = slider.scrollLeft;
    });

    const stopDragging = () => {
        isDown = false;
        slider.style.cursor = 'grab';
        slider.style.userSelect = 'auto';
    };

    slider.addEventListener('mouseleave', stopDragging);
    slider.addEventListener('mouseup', stopDragging);

    slider.addEventListener('mousemove', (e) => {
        if (!isDown) return;
        e.preventDefault();
        const x = e.pageX - slider.offsetLeft;
        const walk = (x - startX) * 2; 
        slider.scrollLeft = scrollLeft - walk;
    });

    slider.style.cursor = 'grab';
});
