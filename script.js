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
    const resultModal = document.getElementById('result-modal');
    const resultList = document.getElementById('result-list');
    const captureArea = document.getElementById('capture-area');
    const closeModal = document.getElementById('close-modal');
    const modalOkBtn = document.getElementById('modal-ok-btn');
    const modalSaveBtn = document.getElementById('modal-save-btn');
    const modalInner = document.getElementById('modal-inner');

    let count = 0;
    let rungs = []; 
    let isGameFinished = false;
    let gameResultsMap = {};
    let itemWidth = 180;
    let inputWidth = 140;
    const ladderHeight = 400;

    const PLAYER_COLORS = [
        '#EF4444', '#F97316', '#EAB308', '#84CC16', '#22C55E', 
        '#10B981', '#14B8A6', '#06B6D4', '#0EA5E9', '#3B82F6',
        '#6366F1', '#8B5CF6', '#A855F7', '#D946EF', '#EC4899',
        '#F43F5E', '#DC2626', '#EA580C', '#D97706', '#4D7C0F'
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
        isGameFinished = false;
        gameResultsMap = {};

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
            
            // Highlight result on click after game finishes
            startIn.addEventListener('click', () => {
                if (isGameFinished && gameResultsMap[i]) {
                    highlightResult(gameResultsMap[i].endIndex, gameResultsMap[i].color);
                }
            });
            startIn.addEventListener('mouseenter', () => {
                if (isGameFinished) startIn.style.cursor = 'pointer';
            });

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

        const animations = [];

        for (let i = 0; i < count; i++) {
            // Lock inputs
            document.getElementById(`start-${i}`).readOnly = true;
            document.getElementById(`end-${i}`).readOnly = true;

            const { pathPoints, finalIndex } = calculatePath(i);
            const color = PLAYER_COLORS[i % PLAYER_COLORS.length];
            gameResultsMap[i] = { endIndex: finalIndex, color };

            const animPromise = animatePath(i, pathPoints, color, finalIndex);
            animations.push(animPromise);
            
            if (i < count - 1) {
                await new Promise(resolve => setTimeout(resolve, 2000));
            }
        }

        // Wait for all animations to complete
        await Promise.all(animations);
        finishGame();
    }

    function finishGame() {
        isGameFinished = true;
        resultList.innerHTML = '';
        
        for (let i = 0; i < count; i++) {
            const playerInput = document.getElementById(`start-${i}`);
            const resultData = gameResultsMap[i];
            const endInput = document.getElementById(`end-${resultData.endIndex}`);
            
            const playerName = playerInput ? playerInput.value || `Player ${i+1}` : `Player ${i+1}`;
            const resultName = endInput ? endInput.value || '?' : '?';

            const item = document.createElement('div');
            item.className = 'flex justify-between items-center p-3 rounded-xl bg-gray-50/50';
            item.style.borderLeftColor = resultData.color;
            item.style.borderLeftWidth = '6px';
            item.style.borderLeftStyle = 'solid';
            
            item.innerHTML = `
                <div class="font-semibold text-gray-700 flex-1 break-words" title="${playerName}">${playerName}</div>
                <div class="text-gray-400 px-4" >→</div>
                <div class="font-bold text-gray-900 flex-1 text-right break-words" title="${resultName}">${resultName}</div>
            `;
            resultList.appendChild(item);
        }

        resultModal.classList.remove('hidden');
    }

    const closePopup = () => resultModal.classList.add('hidden');
    if (closeModal) closeModal.addEventListener('click', closePopup);
    if (modalOkBtn) modalOkBtn.addEventListener('click', closePopup);

    if (modalSaveBtn) {
        modalSaveBtn.addEventListener('click', () => {
            const originalText = modalSaveBtn.innerHTML;
            modalSaveBtn.innerHTML = 'Saving...';

            // Collect result data from the game state
            const items = [];
            for (let i = 0; i < count; i++) {
                const playerInput = document.getElementById(`start-${i}`);
                const resultData = gameResultsMap[i];
                const endInput = document.getElementById(`end-${resultData.endIndex}`);
                const playerName = playerInput ? (playerInput.value || `Player ${i+1}`) : `Player ${i+1}`;
                const resultName = endInput ? (endInput.value || '?') : '?';
                items.push({ playerName, resultName, color: resultData.color });
            }

            // Canvas dimensions
            const dpr = 2;
            const pad = 32;
            const rowH = 56;
            const titleH = 72;
            const cw = 480;
            const ch = pad + titleH + items.length * rowH + pad;

            const canvas = document.createElement('canvas');
            canvas.width = cw * dpr;
            canvas.height = ch * dpr;
            const ctx = canvas.getContext('2d');
            ctx.scale(dpr, dpr);

            // White background
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, cw, ch);

            // Title
            ctx.fillStyle = '#1f2937';
            ctx.font = 'bold 22px system-ui, -apple-system, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('Game Results', cw / 2, pad + titleH / 2);

            // Separator under title
            ctx.strokeStyle = '#e5e7eb';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(pad, pad + titleH);
            ctx.lineTo(cw - pad, pad + titleH);
            ctx.stroke();

            // Draw each row
            items.forEach((item, idx) => {
                const rowY = pad + titleH + idx * rowH;
                const ry = rowY + 6;
                const rh = rowH - 12;
                const rx = pad;
                const rw = cw - pad * 2;
                const r = 10;

                // Draw rounded rect path (reusable)
                const drawRoundedRow = () => {
                    ctx.beginPath();
                    ctx.moveTo(rx + r, ry);
                    ctx.lineTo(rx + rw - r, ry);
                    ctx.arcTo(rx + rw, ry, rx + rw, ry + r, r);
                    ctx.lineTo(rx + rw, ry + rh - r);
                    ctx.arcTo(rx + rw, ry + rh, rx + rw - r, ry + rh, r);
                    ctx.lineTo(rx + r, ry + rh);
                    ctx.arcTo(rx, ry + rh, rx, ry + rh - r, r);
                    ctx.lineTo(rx, ry + r);
                    ctx.arcTo(rx, ry, rx + r, ry, r);
                    ctx.closePath();
                };

                // Row background
                ctx.save();
                drawRoundedRow();
                ctx.fillStyle = '#f9fafb';
                ctx.fill();

                // Left color bar — clipped inside the rounded row shape
                drawRoundedRow();
                ctx.clip();
                ctx.fillStyle = item.color;
                ctx.fillRect(rx, ry, 8, rh);
                ctx.restore();

                const textY = ry + rh / 2;

                // Player name
                ctx.fillStyle = '#374151';
                ctx.font = '600 15px system-ui, -apple-system, sans-serif';
                ctx.textAlign = 'left';
                ctx.textBaseline = 'middle';
                ctx.fillText(item.playerName, rx + 18, textY);

                // Arrow
                ctx.fillStyle = '#9ca3af';
                ctx.font = '14px system-ui, -apple-system, sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText('→', cw / 2, textY);

                // Result
                ctx.fillStyle = '#111827';
                ctx.font = 'bold 15px system-ui, -apple-system, sans-serif';
                ctx.textAlign = 'right';
                ctx.fillText(item.resultName, rx + rw - 12, textY);
            });

            modalSaveBtn.innerHTML = originalText;
            const link = document.createElement('a');
            link.download = 'ghost_leg_results.png';
            link.href = canvas.toDataURL('image/png');
            link.click();
        });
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
