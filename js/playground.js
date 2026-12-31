/**
 * Main execution function that runs after the HTML document has been fully loaded.
 * It finds the interactive components on the page and initializes them.
 */
document.addEventListener('DOMContentLoaded', () => {
    setupPathfindingVisualizer();
    setupCidrSubnetVisualizer();
    setupChoiceGrid();
    setupStatisticalCalculator();
    setupTicTacToeGame();
});


/**
 * Escapes HTML special characters to safely insert user-entered text into markup.
 */
function escapeHtml(value) {
    return String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}


/* ==========================================================================
   1. Accessible Indoor Pathfinding Visualizer
   ========================================================================== */

function setupPathfindingVisualizer() {
    const gridEl = document.getElementById('pf-grid');
    if (!gridEl) return;

    const ROWS = 13;
    const COLS = 23;

    const algorithmSelect = document.getElementById('pf-algorithm');
    const presetSelect = document.getElementById('pf-preset');
    const speedSelect = document.getElementById('pf-speed');
    const accessibleToggle = document.getElementById('pf-accessible-mode');
    const brushButtons = document.querySelectorAll('.pf-brush-btn');
    const runBtn = document.getElementById('pf-run-btn');
    const clearPathBtn = document.getElementById('pf-clear-path-btn');
    const clearAllBtn = document.getElementById('pf-clear-all-btn');

    const statStatus = document.getElementById('pf-stat-status');
    const statVisited = document.getElementById('pf-stat-visited');
    const statSteps = document.getElementById('pf-stat-steps');
    const statTime = document.getElementById('pf-stat-time');

    let grid = [];
    let cells = [];
    let startPos = { r: 6, c: 2 };
    let goalPos = { r: 6, c: 20 };
    let activeBrush = 'wall';
    let isDrawing = false;
    let animationTimers = [];
    let isAnimating = false;

    const keyOf = (r, c) => `${r},${c}`;
    const inBounds = (r, c) => r >= 0 && r < ROWS && c >= 0 && c < COLS;

    function stopAnimations() {
        animationTimers.forEach(id => clearTimeout(id));
        animationTimers = [];
        isAnimating = false;
        runBtn.textContent = 'Visualize Route';
    }

    function createEmptyGrid() {
        grid = Array.from({ length: ROWS }, () => Array(COLS).fill('empty'));
    }

    function buildDomGrid() {
        gridEl.innerHTML = '';
        cells = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
        for (let r = 0; r < ROWS; r++) {
            for (let c = 0; c < COLS; c++) {
                const cell = document.createElement('button');
                cell.type = 'button';
                cell.className = 'pf-cell';
                cell.dataset.r = String(r);
                cell.dataset.c = String(c);
                cell.setAttribute('role', 'gridcell');
                cell.setAttribute('aria-label', `Row ${r + 1}, Column ${c + 1}`);
                gridEl.appendChild(cell);
                cells[r][c] = cell;
            }
        }
    }

    function clearSearchOverlay(resetStats = true) {
        stopAnimations();
        for (let r = 0; r < ROWS; r++) {
            for (let c = 0; c < COLS; c++) {
                cells[r][c].classList.remove('cell-visited', 'cell-path');
            }
        }
        if (resetStats) {
            statStatus.textContent = 'Ready';
            statVisited.textContent = '0';
            statSteps.textContent = '—';
            statTime.textContent = '0.00 ms';
        }
    }

    function renderCell(r, c) {
        const el = cells[r][c];
        const type = grid[r][c];
        el.className = 'pf-cell';
        el.textContent = '';

        if (r === startPos.r && c === startPos.c) {
            el.classList.add('cell-start');
            el.textContent = 'S';
            el.setAttribute('aria-label', `Row ${r + 1}, Column ${c + 1}, Start`);
            return;
        }
        if (r === goalPos.r && c === goalPos.c) {
            el.classList.add('cell-goal');
            el.textContent = 'G';
            el.setAttribute('aria-label', `Row ${r + 1}, Column ${c + 1}, Goal`);
            return;
        }
        if (type === 'wall') {
            el.classList.add('cell-wall');
            el.setAttribute('aria-label', `Row ${r + 1}, Column ${c + 1}, Wall`);
        } else if (type === 'stairs') {
            el.classList.add('cell-stairs');
            el.textContent = '≡';
            el.setAttribute('aria-label', `Row ${r + 1}, Column ${c + 1}, Stairs`);
        } else if (type === 'ramp') {
            el.classList.add('cell-ramp');
            el.textContent = '↗';
            el.setAttribute('aria-label', `Row ${r + 1}, Column ${c + 1}, Accessible Ramp`);
        } else {
            el.setAttribute('aria-label', `Row ${r + 1}, Column ${c + 1}, Open Corridor`);
        }
    }

    function renderAllCells() {
        for (let r = 0; r < ROWS; r++) {
            for (let c = 0; c < COLS; c++) {
                renderCell(r, c);
            }
        }
    }

    function applyBrush(r, c) {
        if (!inBounds(r, c)) return;
        clearSearchOverlay(false);

        if (activeBrush === 'start') {
            if (r === goalPos.r && c === goalPos.c) return;
            const prev = { ...startPos };
            startPos = { r, c };
            grid[r][c] = 'empty';
            renderCell(prev.r, prev.c);
            renderCell(r, c);
            return;
        }

        if (activeBrush === 'goal') {
            if (r === startPos.r && c === startPos.c) return;
            const prev = { ...goalPos };
            goalPos = { r, c };
            grid[r][c] = 'empty';
            renderCell(prev.r, prev.c);
            renderCell(r, c);
            return;
        }

        if ((r === startPos.r && c === startPos.c) || (r === goalPos.r && c === goalPos.c)) {
            return;
        }

        grid[r][c] = activeBrush === 'erase' ? 'empty' : activeBrush;
        renderCell(r, c);
    }

    function loadPreset(name) {
        clearSearchOverlay();
        createEmptyGrid();

        if (name === 'accessible-demo') {
            startPos = { r: 6, c: 2 };
            goalPos = { r: 6, c: 20 };

            // Central architectural partition dividing West Wing and East Wing
            for (let r = 0; r < ROWS; r++) {
                grid[r][10] = 'wall';
                grid[r][14] = 'wall';
            }

            // Direct central shortcut uses stairs (fast if accessible mode is OFF, blocked if ON)
            for (let r = 5; r <= 7; r++) {
                grid[r][10] = 'stairs';
                grid[r][14] = 'stairs';
            }

            // Lower corridor with wheelchair-accessible ramp / elevator bypass
            grid[10][10] = 'ramp';
            grid[11][10] = 'ramp';
            grid[10][14] = 'ramp';
            grid[11][14] = 'ramp';
            for (let c = 11; c <= 13; c++) {
                grid[10][c] = 'ramp';
            }

            // Interior lecture rooms & lobby pillars
            for (let c = 4; c <= 7; c++) {
                grid[3][c] = 'wall';
                grid[9][c] = 'wall';
            }
            for (let c = 16; c <= 19; c++) {
                grid[3][c] = 'wall';
                grid[9][c] = 'wall';
            }
            grid[2][12] = 'wall';
            grid[3][12] = 'wall';
            grid[4][12] = 'wall';
        } else if (name === 'campus-hall') {
            startPos = { r: 1, c: 1 };
            goalPos = { r: 11, c: 21 };

            // Multi-room floor plan with doorways, stairwell, and elevator ramp
            for (let r = 0; r < ROWS; r++) {
                if (r !== 2 && r !== 10) grid[r][6] = 'wall';
                if (r !== 6 && r !== 11) grid[r][12] = 'wall';
                if (r !== 3 && r !== 9) grid[r][17] = 'wall';
            }
            for (let c = 1; c < 6; c++) grid[6][c] = 'wall';
            for (let c = 7; c < 12; c++) grid[4][c] = 'wall';
            for (let c = 13; c < 17; c++) grid[8][c] = 'wall';

            // Stairwell at direct top/mid openings
            grid[2][6] = 'stairs';
            grid[6][12] = 'stairs';
            grid[3][17] = 'stairs';

            // Accessible ramps at southern hallway
            grid[10][6] = 'ramp';
            grid[11][12] = 'ramp';
            grid[9][17] = 'ramp';
        } else if (name === 'random-maze') {
            startPos = { r: 1, c: 1 };
            goalPos = { r: ROWS - 2, c: COLS - 2 };
            for (let r = 0; r < ROWS; r++) {
                for (let c = 0; c < COLS; c++) {
                    if ((r === startPos.r && c === startPos.c) || (r === goalPos.r && c === goalPos.c)) continue;
                    const roll = Math.random();
                    if (roll < 0.25) grid[r][c] = 'wall';
                    else if (roll < 0.30) grid[r][c] = 'stairs';
                    else if (roll < 0.35) grid[r][c] = 'ramp';
                }
            }
            // Keep immediate neighbors around start and goal clear
            grid[1][2] = 'empty';
            grid[2][1] = 'empty';
            grid[ROWS - 2][COLS - 3] = 'empty';
            grid[ROWS - 3][COLS - 2] = 'empty';
        }

        renderAllCells();
    }

    function runSearchAlgorithm() {
        const algo = algorithmSelect.value;
        const accessibleOnly = accessibleToggle.checked;
        const startKey = keyOf(startPos.r, startPos.c);
        const goalKey = keyOf(goalPos.r, goalPos.c);

        const t0 = performance.now();
        const visitedOrder = [];
        const cameFrom = new Map();
        const gScore = new Map([[startKey, 0]]);
        const visitedSet = new Set();

        const dirs = [
            [-1, 0], [0, 1], [1, 0], [0, -1]
        ];

        const heuristic = (r, c) => Math.abs(r - goalPos.r) + Math.abs(c - goalPos.c);

        const stepCost = (r, c) => {
            const cellType = grid[r][c];
            if (cellType === 'ramp') return 0.9; // Slight preference for dedicated accessible connectors
            if (cellType === 'stairs') return 1.5;
            return 1;
        };

        let found = false;

        if (algo === 'bfs') {
            const queue = [{ r: startPos.r, c: startPos.c }];
            visitedSet.add(startKey);
            let head = 0;

            while (head < queue.length) {
                const curr = queue[head++];
                const currKey = keyOf(curr.r, curr.c);
                visitedOrder.push(curr);

                if (currKey === goalKey) {
                    found = true;
                    break;
                }

                for (const [dr, dc] of dirs) {
                    const nr = curr.r + dr;
                    const nc = curr.c + dc;
                    if (!inBounds(nr, nc)) continue;
                    const cellType = grid[nr][nc];
                    if (cellType === 'wall') continue;
                    if (accessibleOnly && cellType === 'stairs') continue;

                    const nKey = keyOf(nr, nc);
                    if (!visitedSet.has(nKey)) {
                        visitedSet.add(nKey);
                        cameFrom.set(nKey, curr);
                        queue.push({ r: nr, c: nc });
                    }
                }
            }
        } else {
            // Priority queue (small grid, simple sorted pull keeps zero dependencies and <1ms runtime)
            const open = [{
                r: startPos.r,
                c: startPos.c,
                g: 0,
                priority: algo === 'dijkstra' ? 0 : heuristic(startPos.r, startPos.c)
            }];

            while (open.length > 0) {
                let bestIdx = 0;
                for (let i = 1; i < open.length; i++) {
                    if (open[i].priority < open[bestIdx].priority) bestIdx = i;
                }
                const curr = open.splice(bestIdx, 1)[0];
                const currKey = keyOf(curr.r, curr.c);

                if (visitedSet.has(currKey)) continue;
                visitedSet.add(currKey);
                visitedOrder.push({ r: curr.r, c: curr.c });

                if (currKey === goalKey) {
                    found = true;
                    break;
                }

                for (const [dr, dc] of dirs) {
                    const nr = curr.r + dr;
                    const nc = curr.c + dc;
                    if (!inBounds(nr, nc)) continue;
                    const cellType = grid[nr][nc];
                    if (cellType === 'wall') continue;
                    if (accessibleOnly && cellType === 'stairs') continue;

                    const nKey = keyOf(nr, nc);
                    const tentativeG = curr.g + stepCost(nr, nc);

                    if (algo === 'greedy') {
                        if (!visitedSet.has(nKey) && !cameFrom.has(nKey)) {
                            cameFrom.set(nKey, curr);
                            open.push({
                                r: nr,
                                c: nc,
                                g: tentativeG,
                                priority: heuristic(nr, nc)
                            });
                        }
                    } else if (tentativeG < (gScore.has(nKey) ? gScore.get(nKey) : Infinity)) {
                        gScore.set(nKey, tentativeG);
                        cameFrom.set(nKey, curr);
                        const h = algo === 'astar' ? heuristic(nr, nc) : 0;
                        open.push({
                            r: nr,
                            c: nc,
                            g: tentativeG,
                            priority: tentativeG + h
                        });
                    }
                }
            }
        }

        const elapsedMs = performance.now() - t0;

        // Reconstruct path
        const path = [];
        if (found) {
            let traceKey = goalKey;
            while (traceKey !== startKey) {
                const prev = cameFrom.get(traceKey);
                if (!prev) break;
                const [r, c] = traceKey.split(',').map(Number);
                path.unshift({ r, c });
                traceKey = keyOf(prev.r, prev.c);
            }
        }

        return { found, visitedOrder, path, elapsedMs };
    }

    function visualize() {
        clearSearchOverlay(false);
        const { found, visitedOrder, path, elapsedMs } = runSearchAlgorithm();

        statTime.textContent = `${elapsedMs.toFixed(2)} ms`;
        statVisited.textContent = String(visitedOrder.length);

        const speed = speedSelect.value;
        const visitDelay = speed === 'instant' ? 0 : speed === 'fast' ? 8 : 22;
        const pathDelay = speed === 'instant' ? 0 : speed === 'fast' ? 18 : 34;

        const finishSummary = () => {
            isAnimating = false;
            runBtn.textContent = 'Visualize Route';
            if (found) {
                const modeLabel = accessibleToggle.checked ? 'Accessible Route Found' : 'Route Found';
                statStatus.textContent = modeLabel;
                statSteps.textContent = `${path.length} steps`;
            } else {
                statStatus.textContent = accessibleToggle.checked ? 'No Accessible Route' : 'No Route Found';
                statSteps.textContent = 'Blocked';
            }
        };

        if (visitDelay === 0) {
            visitedOrder.forEach(({ r, c }) => {
                if ((r === startPos.r && c === startPos.c) || (r === goalPos.r && c === goalPos.c)) return;
                cells[r][c].classList.add('cell-visited');
            });
            path.forEach(({ r, c }) => {
                if ((r === startPos.r && c === startPos.c) || (r === goalPos.r && c === goalPos.c)) return;
                cells[r][c].classList.add('cell-path');
            });
            finishSummary();
            return;
        }

        isAnimating = true;
        statStatus.textContent = 'Searching...';
        statSteps.textContent = '—';
        runBtn.textContent = 'Stop';

        visitedOrder.forEach((node, idx) => {
            const timer = setTimeout(() => {
                if ((node.r !== startPos.r || node.c !== startPos.c) && (node.r !== goalPos.r || node.c !== goalPos.c)) {
                    cells[node.r][node.c].classList.add('cell-visited');
                }
            }, idx * visitDelay);
            animationTimers.push(timer);
        });

        const pathStartTime = visitedOrder.length * visitDelay + 40;

        if (found) {
            path.forEach((node, idx) => {
                const timer = setTimeout(() => {
                    if ((node.r !== startPos.r || node.c !== startPos.c) && (node.r !== goalPos.r || node.c !== goalPos.c)) {
                        cells[node.r][node.c].classList.add('cell-path');
                    }
                    if (idx === path.length - 1) finishSummary();
                }, pathStartTime + idx * pathDelay);
                animationTimers.push(timer);
            });
            if (path.length === 0) {
                animationTimers.push(setTimeout(finishSummary, pathStartTime));
            }
        } else {
            animationTimers.push(setTimeout(finishSummary, pathStartTime));
        }
    }

    // Event Wiring
    brushButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            activeBrush = btn.dataset.brush;
            brushButtons.forEach(b => {
                const isActive = b === btn;
                b.classList.toggle('active', isActive);
                b.setAttribute('aria-pressed', isActive ? 'true' : 'false');
            });
        });
    });

    gridEl.addEventListener('pointerdown', (e) => {
        const cell = e.target.closest('.pf-cell');
        if (!cell) return;
        e.preventDefault();
        isDrawing = true;
        applyBrush(Number(cell.dataset.r), Number(cell.dataset.c));
    });

    gridEl.addEventListener('pointermove', (e) => {
        if (!isDrawing) return;
        const target = document.elementFromPoint(e.clientX, e.clientY);
        const cell = target ? target.closest('.pf-cell') : null;
        if (cell && gridEl.contains(cell)) {
            applyBrush(Number(cell.dataset.r), Number(cell.dataset.c));
        }
    });

    const stopDrawing = () => {
        isDrawing = false;
    };
    window.addEventListener('pointerup', stopDrawing);
    window.addEventListener('pointercancel', stopDrawing);

    gridEl.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        const cell = e.target.closest('.pf-cell');
        if (!cell) return;
        e.preventDefault();
        applyBrush(Number(cell.dataset.r), Number(cell.dataset.c));
    });

    runBtn.addEventListener('click', () => {
        if (isAnimating) {
            clearSearchOverlay();
            return;
        }
        visualize();
    });

    clearPathBtn.addEventListener('click', () => clearSearchOverlay());

    clearAllBtn.addEventListener('click', () => {
        clearSearchOverlay();
        createEmptyGrid();
        renderAllCells();
    });

    presetSelect.addEventListener('change', () => {
        loadPreset(presetSelect.value);
    });

    accessibleToggle.addEventListener('change', () => {
        if (statStatus.textContent !== 'Ready') {
            visualize();
        }
    });

    // Initialize with the Accessible Stairs vs. Ramp demo
    buildDomGrid();
    loadPreset('accessible-demo');
    // Run an instant initial solve so recruiters immediately see the accessible detour on load
    const prevSpeed = speedSelect.value;
    speedSelect.value = 'instant';
    visualize();
    speedSelect.value = prevSpeed;
}


/* ==========================================================================
   2. AWS VPC & CIDR Subnet Visualizer
   ========================================================================== */

function setupCidrSubnetVisualizer() {
    const cidrInput = document.getElementById('cidr-input');
    if (!cidrInput) return;

    const prefixSlider = document.getElementById('cidr-prefix-slider');
    const prefixReadout = document.getElementById('cidr-prefix-readout');
    const awsModeCheckbox = document.getElementById('cidr-aws-mode');
    const copyBtn = document.getElementById('cidr-copy-btn');
    const errorEl = document.getElementById('cidr-error');
    const presetButtons = document.querySelectorAll('.cidr-preset-btn');
    const splitButtons = document.querySelectorAll('.cidr-split-btn');

    const networkEl = document.getElementById('cidr-network');
    const broadcastEl = document.getElementById('cidr-broadcast');
    const maskEl = document.getElementById('cidr-mask');
    const wildcardEl = document.getElementById('cidr-wildcard');
    const rangeEl = document.getElementById('cidr-range');
    const hostsEl = document.getElementById('cidr-hosts');
    const totalIpsEl = document.getElementById('cidr-total-ips');
    const scopeEl = document.getElementById('cidr-scope');

    const awsReservedBox = document.getElementById('cidr-aws-reserved');
    const awsReservedList = document.getElementById('cidr-aws-list');

    const netBitsEl = document.getElementById('cidr-net-bits');
    const hostBitsEl = document.getElementById('cidr-host-bits');
    const binaryGridEl = document.getElementById('cidr-binary-grid');

    const splitBarEl = document.getElementById('cidr-split-bar');
    const splitBodyEl = document.getElementById('cidr-split-body');

    const checkIpInput = document.getElementById('cidr-check-ip');
    const checkResultEl = document.getElementById('cidr-check-result');

    let currentSplitCount = 4;
    let lastValidState = null;

    const SUBNET_COLORS = [
        '#38bdf8', '#34d399', '#fbbf24', '#f97316',
        '#22d3ee', '#4ade80', '#facc15', '#fb7185'
    ];

    const ROLE_LABELS = {
        1: ['Full Block'],
        2: ['Public Tier', 'Private Tier'],
        4: ['Public AZ-a', 'Public AZ-b', 'Private App / Lambda', 'Isolated RDS / DB'],
        8: ['Public AZ-a', 'Public AZ-b', 'App AZ-a', 'App AZ-b', 'DB AZ-a', 'DB AZ-b', 'Mgmt / Bastion', 'Spare / Expansion']
    };

    function parseIpv4(ipStr) {
        const parts = ipStr.trim().split('.');
        if (parts.length !== 4) return null;
        let num = 0;
        for (let i = 0; i < 4; i++) {
            if (!/^\d{1,3}$/.test(parts[i])) return null;
            const octet = Number(parts[i]);
            if (octet < 0 || octet > 255) return null;
            num = ((num << 8) | octet) >>> 0;
        }
        return num >>> 0;
    }

    function intToIpv4(num) {
        return [
            (num >>> 24) & 255,
            (num >>> 16) & 255,
            (num >>> 8) & 255,
            num & 255
        ].join('.');
    }

    function prefixToMask(prefix) {
        if (prefix === 0) return 0;
        return (0xFFFFFFFF << (32 - prefix)) >>> 0;
    }

    function classifyScope(networkInt) {
        const o1 = (networkInt >>> 24) & 255;
        const o2 = (networkInt >>> 16) & 255;
        if (o1 === 10) return 'RFC 1918 Private (10.0.0.0/8)';
        if (o1 === 172 && o2 >= 16 && o2 <= 31) return 'RFC 1918 Private (172.16/12)';
        if (o1 === 192 && o2 === 168) return 'RFC 1918 Private (192.168/16)';
        if (o1 === 100 && o2 >= 64 && o2 <= 127) return 'CGNAT (RFC 6598)';
        if (o1 === 127) return 'Loopback (127.0.0.0/8)';
        if (o1 === 169 && o2 === 254) return 'Link-Local (APIPA)';
        if (o1 >= 224 && o1 <= 239) return 'Multicast';
        return 'Public Routable IPv4';
    }

    function computeBlockStats(ipInt, prefix, awsMode) {
        const mask = prefixToMask(prefix);
        const wildcard = (~mask) >>> 0;
        const network = (ipInt & mask) >>> 0;
        const broadcast = (network | wildcard) >>> 0;
        const totalIps = Math.pow(2, 32 - prefix);

        let usableHosts;
        let firstUsable;
        let lastUsable;
        let awsStatus = 'standard';

        if (awsMode) {
            if (prefix > 28) {
                // AWS VPC IPv4 subnets require at least /28 (16 IPs, 11 usable)
                usableHosts = 0;
                firstUsable = null;
                lastUsable = null;
                awsStatus = 'too-small';
            } else {
                usableHosts = Math.max(0, totalIps - 5);
                firstUsable = (network + 4) >>> 0;
                lastUsable = (broadcast - 1) >>> 0;
                awsStatus = prefix < 16 ? 'too-large' : 'valid';
            }
        } else if (prefix === 32) {
            usableHosts = 1;
            firstUsable = network;
            lastUsable = network;
        } else if (prefix === 31) {
            // RFC 3021 point-to-point link
            usableHosts = 2;
            firstUsable = network;
            lastUsable = broadcast;
        } else {
            usableHosts = Math.max(0, totalIps - 2);
            firstUsable = (network + 1) >>> 0;
            lastUsable = (broadcast - 1) >>> 0;
        }

        return {
            prefix,
            mask,
            wildcard,
            network,
            broadcast,
            totalIps,
            usableHosts,
            firstUsable,
            lastUsable,
            awsStatus
        };
    }

    function parseCidrInput(raw) {
        const trimmed = raw.trim();
        const match = trimmed.match(/^([^/]+)\/(\d{1,2})$/);
        if (!match) return { error: 'Enter a valid IPv4 CIDR block, e.g., 10.0.0.0/16.' };
        const ipInt = parseIpv4(match[1]);
        if (ipInt === null) return { error: 'Invalid IPv4 address. Each octet must be between 0 and 255.' };
        const prefix = Number(match[2]);
        if (Number.isNaN(prefix) || prefix < 8 || prefix > 32) {
            return { error: 'Prefix length must be between /8 and /32.' };
        }
        return { ipInt, prefix };
    }

    function renderBinary(networkInt, prefix) {
        netBitsEl.textContent = String(prefix);
        hostBitsEl.textContent = String(32 - prefix);

        const octets = [
            (networkInt >>> 24) & 255,
            (networkInt >>> 16) & 255,
            (networkInt >>> 8) & 255,
            networkInt & 255
        ];

        binaryGridEl.innerHTML = octets.map((octetVal, octetIdx) => {
            const bits = octetVal.toString(2).padStart(8, '0').split('');
            const bitHtml = bits.map((bit, bitIdx) => {
                const globalBitIndex = octetIdx * 8 + bitIdx;
                const cls = globalBitIndex < prefix ? 'bit-net' : 'bit-host';
                return `<span class="bit-cell ${cls}">${bit}</span>`;
            }).join('');

            return `
                <div class="octet-block">
                    <div class="octet-bits">${bitHtml}</div>
                    <div class="octet-footer">
                        <span>Octet ${octetIdx + 1}</span>
                        <strong>${octetVal}</strong>
                    </div>
                </div>
            `;
        }).join('');
    }

    function renderSubnets(stats, awsMode, checkedIpInt) {
        // Disable split options that would exceed /32
        splitButtons.forEach(btn => {
            const split = Number(btn.dataset.split);
            const extraBits = Math.log2(split);
            const disabled = stats.prefix + extraBits > 32;
            btn.disabled = disabled;
            if (disabled && split === currentSplitCount) {
                currentSplitCount = 1;
            }
        });

        splitButtons.forEach(btn => {
            const active = Number(btn.dataset.split) === currentSplitCount;
            btn.classList.toggle('active', active);
            btn.setAttribute('aria-pressed', active ? 'true' : 'false');
        });

        const extraBits = Math.log2(currentSplitCount);
        const childPrefix = stats.prefix + extraBits;
        const childSize = Math.pow(2, 32 - childPrefix);
        const roles = ROLE_LABELS[currentSplitCount] || [];

        const subnets = [];
        for (let i = 0; i < currentSplitCount; i++) {
            const childNetwork = (stats.network + i * childSize) >>> 0;
            const childStats = computeBlockStats(childNetwork, childPrefix, awsMode);
            subnets.push({
                index: i,
                role: roles[i] || `Subnet ${i + 1}`,
                color: SUBNET_COLORS[i % SUBNET_COLORS.length],
                stats: childStats
            });
        }

        splitBarEl.innerHTML = subnets.map(s =>
            `<span class="cidr-split-segment" style="background-color:${s.color}" title="${escapeHtml(s.role)}: ${intToIpv4(s.stats.network)}/${s.stats.prefix}"></span>`
        ).join('');

        let matchedSubnet = null;

        splitBodyEl.innerHTML = subnets.map(s => {
            const isMatch = checkedIpInt !== null &&
                checkedIpInt >= s.stats.network &&
                checkedIpInt <= s.stats.broadcast;
            if (isMatch) matchedSubnet = s;

            const cidrLabel = `${intToIpv4(s.stats.network)}/${s.stats.prefix}`;
            let rangeText;
            if (s.stats.awsStatus === 'too-small') {
                rangeText = 'Invalid for AWS (< /28)';
            } else if (s.stats.firstUsable !== null && s.stats.lastUsable !== null) {
                rangeText = `${intToIpv4(s.stats.firstUsable)} – ${intToIpv4(s.stats.lastUsable)}`;
            } else {
                rangeText = 'No usable hosts';
            }

            return `
                <tr data-cidr="${cidrLabel}" class="${isMatch ? 'is-matched' : ''}" title="Click to inspect ${cidrLabel}">
                    <td data-label="Tier / Role"><span class="subnet-role-val"><span class="subnet-dot" style="background-color:${s.color}"></span>${escapeHtml(s.role)}</span></td>
                    <td data-label="Subnet CIDR" class="mono-cell">${cidrLabel}</td>
                    <td data-label="Usable Range" class="mono-cell">${rangeText}</td>
                    <td data-label="Usable IPs" class="mono-cell">${s.stats.usableHosts.toLocaleString()}</td>
                </tr>
            `;
        }).join('');

        return matchedSubnet;
    }

    function renderIpCheck(stats, matchedSubnet) {
        const raw = checkIpInput.value.trim();
        if (!raw) {
            checkResultEl.className = 'cidr-check-result';
            checkResultEl.textContent = 'Enter an IPv4 address above to test CIDR membership.';
            return;
        }
        const ipInt = parseIpv4(raw);
        if (ipInt === null) {
            checkResultEl.className = 'cidr-check-result is-miss';
            checkResultEl.innerHTML = `<strong>Invalid IPv4:</strong> "${escapeHtml(raw)}" is not a valid dotted-quad address.`;
            return;
        }

        const inBlock = ipInt >= stats.network && ipInt <= stats.broadcast;
        const cidrLabel = `${intToIpv4(stats.network)}/${stats.prefix}`;

        if (inBlock) {
            const subnetNote = matchedSubnet && currentSplitCount > 1
                ? `<br>Matches split subnet <strong>${escapeHtml(matchedSubnet.role)}</strong> (<code>${intToIpv4(matchedSubnet.stats.network)}/${matchedSubnet.stats.prefix}</code>).`
                : '';
            checkResultEl.className = 'cidr-check-result is-match';
            checkResultEl.innerHTML = `<strong>Inside block:</strong> <code>${escapeHtml(raw)}</code> belongs to <code>${cidrLabel}</code>.${subnetNote}`;
        } else {
            checkResultEl.className = 'cidr-check-result is-miss';
            checkResultEl.innerHTML = `<strong>Outside block:</strong> <code>${escapeHtml(raw)}</code> does not fall inside <code>${cidrLabel}</code>.`;
        }
    }

    function update() {
        const parsed = parseCidrInput(cidrInput.value);
        if (parsed.error) {
            errorEl.textContent = parsed.error;
            errorEl.classList.remove('hidden');
            return;
        }
        errorEl.classList.add('hidden');

        const awsMode = awsModeCheckbox.checked;
        const stats = computeBlockStats(parsed.ipInt, parsed.prefix, awsMode);
        lastValidState = { stats, awsMode };

        prefixSlider.value = String(stats.prefix);
        prefixReadout.textContent = `/${stats.prefix}`;

        const cidrLabel = `${intToIpv4(stats.network)}/${stats.prefix}`;
        networkEl.textContent = cidrLabel;
        broadcastEl.textContent = intToIpv4(stats.broadcast);
        maskEl.textContent = intToIpv4(stats.mask);
        wildcardEl.textContent = `Wildcard: ${intToIpv4(stats.wildcard)}`;

        if (stats.awsStatus === 'too-small') {
            rangeEl.textContent = 'Invalid for AWS (use /16–/28)';
        } else if (stats.firstUsable !== null && stats.lastUsable !== null) {
            rangeEl.textContent = `${intToIpv4(stats.firstUsable)} – ${intToIpv4(stats.lastUsable)}`;
        } else {
            rangeEl.textContent = 'None';
        }

        hostsEl.textContent = stats.usableHosts.toLocaleString();
        totalIpsEl.textContent = `${stats.totalIps.toLocaleString()} total IPs`;
        scopeEl.textContent = classifyScope(stats.network);

        // AWS Reserved IP Breakdown & VPC Prefix Guardrails (/16 to /28)
        if (awsMode && stats.awsStatus === 'too-small') {
            awsReservedBox.classList.remove('hidden');
            awsReservedList.innerHTML = `<span class="aws-reserved-chip is-warning"><strong>/${stats.prefix} unsupported in AWS VPC:</strong> AWS IPv4 VPC subnets must be between <strong>/16</strong> and <strong>/28</strong> (min 16 IPs / 11 usable). Uncheck AWS VPC Mode for standard point-to-point or /29–/32 networking.</span>`;
        } else if (awsMode) {
            awsReservedBox.classList.remove('hidden');
            const chips = [];
            if (stats.awsStatus === 'too-large') {
                chips.push(`<span class="aws-reserved-chip is-warning"><strong>/${stats.prefix} exceeds AWS VPC /16 max:</strong> AWS allows IPv4 VPC blocks from <strong>/16</strong> to <strong>/28</strong>. Showing 5-IP reservation math for reference.</span>`);
            }
            const reservedEntries = [
                { ip: intToIpv4(stats.network), role: 'Network ID' },
                { ip: intToIpv4((stats.network + 1) >>> 0), role: 'VPC Router' },
                { ip: intToIpv4((stats.network + 2) >>> 0), role: 'Amazon DNS' },
                { ip: intToIpv4((stats.network + 3) >>> 0), role: 'Future Use' },
                { ip: intToIpv4(stats.broadcast), role: 'Broadcast' }
            ];
            reservedEntries.forEach(item => {
                chips.push(`<span class="aws-reserved-chip"><strong>${item.ip}</strong> ${item.role}</span>`);
            });
            awsReservedList.innerHTML = chips.join('');
        } else {
            awsReservedBox.classList.add('hidden');
        }

        renderBinary(stats.network, stats.prefix);
        const checkedIpInt = parseIpv4(checkIpInput.value);
        const matchedSubnet = renderSubnets(stats, awsMode, checkedIpInt);
        renderIpCheck(stats, matchedSubnet);
    }

    // Event listeners
    cidrInput.addEventListener('input', update);

    prefixSlider.addEventListener('input', () => {
        const newPrefix = Number(prefixSlider.value);
        const currentRaw = cidrInput.value.trim().split('/')[0];
        const ipInt = parseIpv4(currentRaw);
        const baseIp = ipInt !== null ? intToIpv4((ipInt & prefixToMask(newPrefix)) >>> 0) : '10.0.0.0';
        cidrInput.value = `${baseIp}/${newPrefix}`;
        update();
    });

    awsModeCheckbox.addEventListener('change', update);
    checkIpInput.addEventListener('input', update);

    presetButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            cidrInput.value = btn.dataset.cidr;
            const parsed = parseCidrInput(btn.dataset.cidr);
            if (!parsed.error) {
                const offset = parsed.prefix <= 24 ? 10 : 1;
                checkIpInput.value = intToIpv4((parsed.ipInt + offset) >>> 0);
            }
            update();
        });
    });

    splitButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            if (btn.disabled) return;
            currentSplitCount = Number(btn.dataset.split);
            update();
        });
    });

    splitBodyEl.addEventListener('click', (e) => {
        const row = e.target.closest('tr[data-cidr]');
        if (!row) return;
        cidrInput.value = row.dataset.cidr;
        update();
    });

    copyBtn.addEventListener('click', async () => {
        if (!lastValidState) return;
        const { stats, awsMode } = lastValidState;
        const rangeSummary = stats.awsStatus === 'too-small'
            ? 'Invalid for AWS (use /16-/28)'
            : (stats.firstUsable !== null ? `${intToIpv4(stats.firstUsable)} - ${intToIpv4(stats.lastUsable)}` : 'None');
        const summary = [
            `CIDR: ${intToIpv4(stats.network)}/${stats.prefix}`,
            `Subnet Mask: ${intToIpv4(stats.mask)} (Wildcard: ${intToIpv4(stats.wildcard)})`,
            `Broadcast: ${intToIpv4(stats.broadcast)}`,
            `Usable Hosts (${awsMode ? 'AWS VPC Mode' : 'Standard'}): ${stats.usableHosts.toLocaleString()} / ${stats.totalIps.toLocaleString()} total`,
            `Usable Range: ${rangeSummary}`
        ].join('\n');

        try {
            if (navigator.clipboard && navigator.clipboard.writeText) {
                await navigator.clipboard.writeText(summary);
            }
            const original = copyBtn.textContent;
            copyBtn.textContent = 'Copied!';
            setTimeout(() => { copyBtn.textContent = original; }, 1600);
        } catch {
            copyBtn.textContent = 'Copy Failed';
            setTimeout(() => { copyBtn.textContent = 'Copy Summary'; }, 1600);
        }
    });

    update();
}


/* ==========================================================================
   3. ChoiceGrid Decision Maker
   ========================================================================== */

function setupChoiceGrid() {
    const container = document.querySelector('.choicegrid-container');
    if (!container) return;

    const state = {
        options: [],
        criteria: [],
        scores: {},
    };

    const optionInput = document.getElementById('cg-option-input');
    const addOptionBtn = document.getElementById('cg-add-option-btn');
    const optionsList = document.getElementById('cg-options-list');
    const criteriaList = document.getElementById('cg-criteria-list');
    const addCriterionBtn = document.getElementById('cg-add-criterion-btn');
    const totalWeightEl = document.getElementById('cg-total-weight');
    const scoringGridContainer = document.getElementById('cg-scoring-grid-container');
    const scoringTable = document.getElementById('cg-scoring-table');
    const resultsContainer = document.getElementById('cg-results-container');
    const winnerDisplay = document.getElementById('cg-winner-display');
    const viewToggles = document.querySelectorAll('.cg-view-toggle');

    let barChartInstance = null;
    let radarChartInstance = null;

    function getChartPalette() {
        const isDark = document.documentElement.classList.contains('theme-dark');
        return {
            text: isDark ? '#cbd5e1' : '#334155',
            grid: isDark ? 'rgba(148, 163, 184, 0.16)' : 'rgba(15, 23, 42, 0.1)',
        };
    }

    function initializeWithSampleData() {
        state.options = [
            { id: 1, name: 'Laptop A' },
            { id: 2, name: 'Laptop B' },
        ];
        state.criteria = [
            { id: 1, name: 'Price', weight: 40 },
            { id: 2, name: 'Performance', weight: 30 },
            { id: 3, name: 'Battery Life', weight: 20 },
            { id: 4, name: 'Portability', weight: 10 },
        ];
        state.scores = {
            '1-1': 8, '1-2': 9, '1-3': 6, '1-4': 7,
            '2-1': 6, '2-2': 7, '2-3': 9, '2-4': 9,
        };
        render();
    }

    addOptionBtn.addEventListener('click', handleAddOption);
    optionInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') handleAddOption();
    });
    addCriterionBtn.addEventListener('click', handleAddCriterion);
    viewToggles.forEach(btn => btn.addEventListener('click', handleViewToggle));

    window.addEventListener('portfolio-theme-change', () => {
        renderResults();
    });

    function handleAddOption() {
        const name = optionInput.value.trim();
        if (name) {
            const newOption = { id: Date.now(), name };
            state.options.push(newOption);
            optionInput.value = '';
            render();
        }
    }

    function handleAddCriterion() {
        const newCriterion = { id: Date.now(), name: 'New Criterion', weight: 10 };
        state.criteria.push(newCriterion);
        render();
    }

    function handleViewToggle(e) {
        const btnTarget = e.currentTarget || e.target;
        if (!btnTarget) return;
        const selectedView = btnTarget.dataset.view;
        viewToggles.forEach(btn => {
            const isActive = btn.dataset.view === selectedView;
            btn.classList.toggle('active', isActive);
            btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
        });
        document.querySelectorAll('.cg-view-content').forEach(view => {
            view.classList.toggle('hidden', view.id !== `cg-${selectedView}-view`);
        });
        if (selectedView === 'treemap') {
            renderTreemap(calculateResults());
        }
    }

    function calculateResults() {
        const totalWeight = state.criteria.reduce((sum, c) => sum + c.weight, 0);
        if (totalWeight === 0) return [];
        return state.options.map(option => {
            let finalScore = 0;
            const criteriaScores = {};
            state.criteria.forEach(criterion => {
                const score = state.scores[`${option.id}-${criterion.id}`] || 0;
                const weightedScore = (score / 10) * (criterion.weight / totalWeight) * 100;
                finalScore += weightedScore;
                criteriaScores[criterion.id] = weightedScore;
            });
            return { ...option, finalScore: parseFloat(finalScore.toFixed(2)), criteriaScores };
        }).sort((a, b) => b.finalScore - a.finalScore);
    }

    function render() {
        renderOptionsList();
        renderCriteriaList();
        renderScoringGrid();
        renderResults();
    }

    function renderOptionsList() {
        optionsList.innerHTML = state.options.map(option => {
            const safeName = escapeHtml(option.name);
            return `
            <div class="list-item">
                <span>${safeName}</span>
                <button type="button" class="delete-btn" data-id="${option.id}" data-type="option" aria-label="Remove option ${safeName}">&times;</button>
            </div>
        `;
        }).join('');
    }

    function renderCriteriaList() {
        criteriaList.innerHTML = state.criteria.map(criterion => {
            const safeName = escapeHtml(criterion.name);
            return `
            <div class="criterion-item">
                <input type="text" value="${safeName}" data-id="${criterion.id}" class="criterion-name-input" aria-label="Criterion name">
                <input type="range" min="0" max="100" value="${criterion.weight}" data-id="${criterion.id}" class="criterion-weight-slider" aria-label="Weight for ${safeName}">
                <span class="criterion-weight-label">${criterion.weight}%</span>
                <button type="button" class="delete-btn" data-id="${criterion.id}" data-type="criterion" aria-label="Remove criterion ${safeName}">&times;</button>
            </div>
        `;
        }).join('');
        updateTotalWeight();
    }

    function renderScoringGrid() {
        if (state.options.length === 0 || state.criteria.length === 0) {
            scoringGridContainer.classList.add('hidden');
            return;
        }
        scoringGridContainer.classList.remove('hidden');
        let headerHtml = '<thead><tr><th scope="col">Option</th>';
        state.criteria.forEach(c => { headerHtml += `<th scope="col">${escapeHtml(c.name)}</th>`; });
        headerHtml += '</tr></thead>';
        let bodyHtml = '<tbody>';
        state.options.forEach(option => {
            const safeOptionName = escapeHtml(option.name);
            bodyHtml += `<tr><th scope="row">${safeOptionName}</th>`;
            state.criteria.forEach(criterion => {
                const scoreKey = `${option.id}-${criterion.id}`;
                const score = state.scores[scoreKey] || 0;
                const safeCriterionName = escapeHtml(criterion.name);
                bodyHtml += `<td><input type="number" min="0" max="10" value="${score}" data-option-id="${option.id}" data-criterion-id="${criterion.id}" class="score-input" aria-label="Score for ${safeOptionName} on ${safeCriterionName}"></td>`;
            });
            bodyHtml += '</tr>';
        });
        bodyHtml += '</tbody>';
        scoringTable.innerHTML = headerHtml + bodyHtml;
    }

    function renderResults() {
        if (state.options.length === 0 || state.criteria.length === 0) {
            resultsContainer.classList.add('hidden');
            return;
        }
        resultsContainer.classList.remove('hidden');
        const results = calculateResults();
        if (results.length > 0 && results[0].finalScore > 0) {
            const winner = results[0];
            winnerDisplay.innerHTML = `<strong>Winner:</strong> ${escapeHtml(winner.name)} (Score: ${winner.finalScore.toFixed(1)})`;
        } else {
            winnerDisplay.textContent = 'Enter scores to see the winner.';
        }
        renderTreemap(results);
        renderBarChart(results);
        renderRadarChart(results);
    }

    function renderTreemap(results) {
        const svgEl = document.getElementById('cg-treemap-svg');
        if (!svgEl) return;

        if (typeof d3 === 'undefined') {
            if (results.length === 0) {
                svgEl.innerHTML = '';
                return;
            }
            const width = Math.max(320, Math.floor(svgEl.getBoundingClientRect().width || 600));
            const rowHeight = 52;
            const height = Math.max(140, results.length * rowHeight + 24);
            const palette = ['#0284c7', '#059669', '#d97706', '#0891b2', '#ea580c', '#16a34a'];
            const maxScore = Math.max(100, ...results.map(r => r.finalScore));
            svgEl.setAttribute('viewBox', `0 0 ${width} ${height}`);
            svgEl.setAttribute('height', String(height));
            const bars = results.map((res, idx) => {
                const y = 14 + idx * rowHeight;
                const barWidth = Math.max(24, ((width - 32) * res.finalScore) / maxScore);
                const color = palette[idx % palette.length];
                return `
                    <g transform="translate(16,${y})">
                        <rect width="${width - 32}" height="38" rx="8" fill="rgba(148,163,184,0.12)"></rect>
                        <rect width="${barWidth.toFixed(1)}" height="38" rx="8" fill="${color}" opacity="0.88"></rect>
                        <text x="12" y="24" fill="#ffffff" font-size="13" font-weight="700" font-family="Inter, sans-serif">${escapeHtml(res.name)} — ${res.finalScore.toFixed(1)} / 100</text>
                    </g>
                `;
            }).join('');
            svgEl.innerHTML = bars;
            return;
        }

        const svg = d3.select("#cg-treemap-svg");
        svg.selectAll("*").remove();
        if (results.length === 0) return;

        svg.attr("height", 360);

        const width = svg.node().getBoundingClientRect().width;
        const height = 360;
        if (width <= 0) return;

        const treemapData = {
            name: "root",
            children: results.map(res => ({
                name: res.name,
                children: state.criteria.map(criterion => ({
                    name: criterion.name,
                    score: res.criteriaScores[criterion.id] || 0
                }))
            }))
        };

        const root = d3.hierarchy(treemapData)
            .sum(d => Math.max(0, d.score || 0))
            .sort((a, b) => b.value - a.value);

        if (!root.value || root.value <= 0) return;

        d3.treemap()
            .size([width, height])
            .paddingTop(28)
            .paddingInner(2)
            (root);

        const color = d3.scaleOrdinal(['#0284c7', '#059669', '#d97706', '#0891b2', '#ea580c', '#16a34a']);

        const node = svg.selectAll("g")
            .data(root.children || [])
            .join("g")
            .attr("transform", d => `translate(${d.x0},${d.y0})`);

        node.append("rect")
            .attr("width", d => Math.max(0, d.x1 - d.x0))
            .attr("height", 28)
            .attr("fill", d => color(d.data.name));

        node.append("text")
            .attr("x", 8)
            .attr("y", 19)
            .text(d => `${d.data.name} (${d.value.toFixed(1)})`)
            .attr("font-size", "13px")
            .attr("fill", "white")
            .attr("font-weight", "bold");

        const leaf = node.selectAll("g")
            .data(d => d.children || [])
            .join("g")
            .attr("transform", d => `translate(${d.x0 - d.parent.x0},${d.y0 - d.parent.y0})`);

        leaf.append("rect")
            .attr("width", d => Math.max(0, d.x1 - d.x0))
            .attr("height", d => Math.max(0, d.y1 - d.y0))
            .attr("fill", d => color(d.parent.data.name))
            .attr("opacity", 0.72);

        leaf.append("text")
            .attr("x", 6)
            .attr("y", 16)
            .text(d => `${d.data.name} (${d.value.toFixed(1)})`)
            .attr("fill", "white")
            .each(function(d) {
                const text = d3.select(this);
                const rectWidth = d.x1 - d.x0;
                const rectHeight = d.y1 - d.y0;
                let fontSize = 12;
                text.attr("font-size", `${fontSize}px`);

                while (text.node().getComputedTextLength() > rectWidth - 10 && fontSize > 7) {
                    fontSize--;
                    text.attr("font-size", `${fontSize}px`);
                }

                if (text.node().getComputedTextLength() > rectWidth - 10 || text.node().getBBox().height > rectHeight) {
                    text.style("display", "none");
                }
            });
    }

    function renderBarChart(results) {
        if (typeof Chart === 'undefined' || typeof d3 === 'undefined') return;
        const ctx = document.getElementById('cg-bar-chart-canvas').getContext('2d');
        if (barChartInstance) barChartInstance.destroy();
        if (results.length === 0) return;
        const palette = getChartPalette();
        const chartColors = ['#38bdf8', '#34d399', '#fbbf24', '#f97316', '#22d3ee', '#4ade80'];
        const labels = results.map(r => r.name);
        const datasets = state.criteria.map((criterion, index) => ({
            label: criterion.name,
            data: results.map(r => r.criteriaScores[criterion.id] || 0),
            backgroundColor: chartColors[index % chartColors.length],
        }));
        barChartInstance = new Chart(ctx, {
            type: 'bar',
            data: { labels, datasets },
            options: {
                responsive: true,
                plugins: { legend: { labels: { color: palette.text } } },
                scales: {
                    x: { stacked: true, ticks: { color: palette.text }, grid: { color: palette.grid } },
                    y: { stacked: true, beginAtZero: true, ticks: { color: palette.text }, grid: { color: palette.grid } }
                }
            }
        });
    }

    function renderRadarChart(results) {
        if (typeof Chart === 'undefined' || typeof d3 === 'undefined') return;
        const ctx = document.getElementById('cg-radar-chart-canvas').getContext('2d');
        if (radarChartInstance) radarChartInstance.destroy();
        if (results.length === 0) return;
        const palette = getChartPalette();
        const chartColors = ['#38bdf8', '#34d399', '#fbbf24', '#f97316'];
        const labels = state.criteria.map(c => c.name);
        const datasets = results.map((result, index) => {
            const color = chartColors[index % chartColors.length];
            const fillColor = d3.color(color);
            if (fillColor) fillColor.opacity = 0.22;
            return {
                label: result.name,
                data: state.criteria.map(c => state.scores[`${result.id}-${c.id}`] || 0),
                fill: true,
                backgroundColor: fillColor ? fillColor.formatRgb() : color,
                borderColor: color,
            };
        });
        radarChartInstance = new Chart(ctx, {
            type: 'radar',
            data: { labels, datasets },
            options: {
                responsive: true,
                plugins: { legend: { labels: { color: palette.text } } },
                scales: {
                    r: {
                        suggestedMin: 0,
                        suggestedMax: 10,
                        angleLines: { color: palette.grid },
                        grid: { color: palette.grid },
                        pointLabels: { color: palette.text },
                        ticks: { color: palette.text, backdropColor: 'transparent' }
                    }
                }
            }
        });
    }

    container.addEventListener('input', (e) => {
        const { id } = e.target.dataset;
        if (e.target.matches('.criterion-name-input')) {
            const criterion = state.criteria.find(c => c.id == id);
            if (criterion) criterion.name = e.target.value;
            renderScoringGrid();
            renderResults();
        } else if (e.target.matches('.criterion-weight-slider')) {
            const criterion = state.criteria.find(c => c.id == id);
            if (criterion) {
                criterion.weight = parseInt(e.target.value, 10);
                const label = e.target.nextElementSibling;
                if (label && label.classList.contains('criterion-weight-label')) {
                    label.textContent = `${criterion.weight}%`;
                }
                updateTotalWeight();
                renderResults();
            }
        } else if (e.target.matches('.score-input')) {
            const { optionId, criterionId } = e.target.dataset;
            const score = parseInt(e.target.value, 10);
            if (score >= 0 && score <= 10) {
                state.scores[`${optionId}-${criterionId}`] = score;
            } else if (e.target.value === '') {
                state.scores[`${optionId}-${criterionId}`] = 0;
            }
            renderResults();
        }
    });

    container.addEventListener('click', (e) => {
        if (e.target.matches('.delete-btn')) {
            const { id, type } = e.target.dataset;
            if (type === 'option') {
                state.options = state.options.filter(o => o.id != id);
            } else if (type === 'criterion') {
                state.criteria = state.criteria.filter(c => c.id != id);
            }
            render();
        }
    });

    function updateTotalWeight() {
        const total = state.criteria.reduce((sum, c) => sum + c.weight, 0);
        totalWeightEl.textContent = `${total}%`;
        totalWeightEl.style.color = total === 100 ? 'var(--accent-secondary)' : 'var(--accent-danger)';
    }

    initializeWithSampleData();
    handleViewToggle({ target: document.querySelector('.cg-view-toggle[data-view="treemap"]') });
}


/* ==========================================================================
   4. Statistical Calculator
   ========================================================================== */

function setupStatisticalCalculator() {
    const calculateBtn = document.getElementById('calculate-btn');
    if (!calculateBtn) return;

    const num1Input = document.getElementById('num1');
    const num2Input = document.getElementById('num2');
    const num3Input = document.getElementById('num3');
    const errorMessage = document.getElementById('error-message');

    calculateBtn.addEventListener('click', () => {
        errorMessage.textContent = '';
        if (num1Input.value === '' || num2Input.value === '' || num3Input.value === '') {
            errorMessage.textContent = 'Please enter all three numbers.';
            return;
        }
        const rawNumbers = [
            parseFloat(num1Input.value),
            parseFloat(num2Input.value),
            parseFloat(num3Input.value)
        ];
        if (rawNumbers.some(Number.isNaN)) {
            errorMessage.textContent = 'Please enter valid numbers.';
            return;
        }
        const numbers = rawNumbers.sort((a, b) => a - b);
        const min = numbers[0];
        const max = numbers[2];
        const median = numbers[1];
        const sum = numbers.reduce((total, current) => total + current, 0);
        const average = (sum / numbers.length).toFixed(2);
        const range = parseFloat((max - min).toFixed(6));
        document.getElementById('max-result').textContent = max;
        document.getElementById('min-result').textContent = min;
        document.getElementById('avg-result').textContent = average;
        document.getElementById('median-result').textContent = median;
        document.getElementById('range-result').textContent = range;
    });
}


/* ==========================================================================
   5. Tic-Tac-Toe Game
   ========================================================================== */

function setupTicTacToeGame() {
    const tictactoeBoard = document.getElementById('tictactoe-board');
    if (!tictactoeBoard) return;

    const statusDisplay = document.getElementById('game-status');
    const scoreXDisplay = document.getElementById('score-x');
    const scoreODisplay = document.getElementById('score-o');
    const restartBtn = document.getElementById('restart-game-btn');
    const clearScoreBtn = document.getElementById('clear-score-btn');

    let board = ['', '', '', '', '', '', '', '', ''];
    let currentPlayer = 'X';
    let isGameActive = true;
    let scores = { X: 0, O: 0 };

    const winningConditions = [
        [0, 1, 2], [3, 4, 5], [6, 7, 8],
        [0, 3, 6], [1, 4, 7], [2, 5, 8],
        [0, 4, 8], [2, 4, 6]
    ];

    function getCellLabel(index, value) {
        const row = Math.floor(index / 3) + 1;
        const col = (index % 3) + 1;
        return `Row ${row}, Column ${col}, ${value || 'empty'}`;
    }

    function handleResultValidation() {
        let winningLine = null;
        for (const winCondition of winningConditions) {
            const [a, b, c] = winCondition;
            if (board[a] && board[a] === board[b] && board[a] === board[c]) {
                winningLine = winCondition;
                break;
            }
        }
        if (winningLine) {
            statusDisplay.textContent = `Player ${currentPlayer} has won!`;
            scores[currentPlayer]++;
            updateScore();
            isGameActive = false;
            const cellNodes = tictactoeBoard.querySelectorAll('.cell');
            winningLine.forEach(idx => cellNodes[idx].classList.add('winning-cell'));
            return;
        }
        if (!board.includes('')) {
            statusDisplay.textContent = "It's a draw!";
            isGameActive = false;
            return;
        }
        changePlayer();
    }

    function changePlayer() {
        currentPlayer = currentPlayer === 'X' ? 'O' : 'X';
        statusDisplay.textContent = `Player ${currentPlayer}'s Turn`;
    }

    function handleCellClick(e) {
        const clickedCell = e.currentTarget;
        const clickedCellIndex = parseInt(clickedCell.getAttribute('data-cell-index'), 10);
        if (board[clickedCellIndex] !== '' || !isGameActive) return;
        board[clickedCellIndex] = currentPlayer;
        clickedCell.textContent = currentPlayer;
        clickedCell.classList.add(currentPlayer.toLowerCase());
        clickedCell.setAttribute('aria-label', getCellLabel(clickedCellIndex, currentPlayer));
        handleResultValidation();
    }

    function restartGame() {
        board = ['', '', '', '', '', '', '', '', ''];
        isGameActive = true;
        currentPlayer = 'X';
        statusDisplay.textContent = `Player ${currentPlayer}'s Turn`;
        tictactoeBoard.querySelectorAll('.cell').forEach((cell, idx) => {
            cell.textContent = '';
            cell.classList.remove('x', 'o', 'winning-cell');
            cell.setAttribute('aria-label', getCellLabel(idx, ''));
        });
    }

    function updateScore() {
        scoreXDisplay.textContent = scores.X;
        scoreODisplay.textContent = scores.O;
    }

    function clearScore() {
        scores = { X: 0, O: 0 };
        updateScore();
    }

    tictactoeBoard.innerHTML = '';
    for (let i = 0; i < 9; i++) {
        const cell = document.createElement('button');
        cell.type = 'button';
        cell.classList.add('cell');
        cell.setAttribute('data-cell-index', i);
        cell.setAttribute('aria-label', getCellLabel(i, ''));
        cell.addEventListener('click', handleCellClick);
        tictactoeBoard.appendChild(cell);
    }

    restartBtn.addEventListener('click', restartGame);
    clearScoreBtn.addEventListener('click', clearScore);
}
