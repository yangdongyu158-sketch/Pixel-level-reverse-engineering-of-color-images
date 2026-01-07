/**
 * Pixel-Level Reverse Design System - Main Application
 * Complete frontend implementation with real-time processing
 */

import {
    LabColorSpace,
    DatabaseGenerator,
    SmartColorSolver,
    CONFIG
} from './core-algorithms.js';

// ==========================================
// Application State
// ==========================================

class ApplicationState {
    constructor() {
        this.solver = null;
        this.imageData = null;
        this.results = null;
        this.isProcessing = false;
        this.initializePromise = null;
    }
}

const appState = new ApplicationState();

// ==========================================
// DOM Elements
// ==========================================

const elements = {
    uploadArea: document.getElementById('uploadArea'),
    imageInput: document.getElementById('imageInput'),
    previewContainer: document.getElementById('previewContainer'),
    imagePreview: document.getElementById('imagePreview'),
    processBtn: document.getElementById('processBtn'),
    downloadAllBtn: document.getElementById('downloadAllBtn'),
    resetBtn: document.getElementById('resetBtn'),
    loading: document.getElementById('loading'),
    resultsSection: document.getElementById('resultsSection'),

    // Display elements
    resolution: document.getElementById('resolution'),
    totalPixels: document.getElementById('totalPixels'),
    processingTime: document.getElementById('processingTime'),
    avgDeltaE: document.getElementById('avgDeltaE'),

    // Result images
    resultOriginal: document.getElementById('resultOriginal'),
    resultC: document.getElementById('resultC'),
    resultM: document.getElementById('resultM'),
    resultY: document.getElementById('resultY'),
    resultK: document.getElementById('resultK'),

    // Table values
    tableResolution: document.getElementById('tableResolution'),
    tableTotalPixels: document.getElementById('tableTotalPixels'),
    tableUniqueColors: document.getElementById('tableUniqueColors'),
    tableCompressionRatio: document.getElementById('tableCompressionRatio'),
    tableProcessingTime: document.getElementById('tableProcessingTime'),
    tableAvgDeltaE: document.getElementById('tableAvgDeltaE'),
    tableHardPixelRatio: document.getElementById('tableHardPixelRatio'),
    tableTotalHardPixels: document.getElementById('tableTotalHardPixels'),

    // Metrics
    speedMetric: document.getElementById('speedMetric'),
    accuracyMetric: document.getElementById('accuracyMetric'),
    successMetric: document.getElementById('successMetric'),
    memoryMetric: document.getElementById('memoryMetric'),
    algorithmStatus: document.getElementById('algorithmStatus')
};

// ==========================================
// Initialization
// ==========================================

async function initializeSolver() {
    if (appState.initializePromise) {
        return appState.initializePromise;
    }

    elements.algorithmStatus.textContent = 'Initializing...';
    elements.algorithmStatus.className = 'status-value processing';

    appState.initializePromise = new Promise((resolve) => {
        // Use setTimeout to allow UI update
        setTimeout(() => {
            try {
                console.log('Initializing solver...');
                appState.solver = new SmartColorSolver();
                elements.algorithmStatus.textContent = 'Ready';
                elements.algorithmStatus.className = 'status-value ready';
                resolve();
            } catch (error) {
                console.error('Initialization failed:', error);
                elements.algorithmStatus.textContent = 'Error';
                elements.algorithmStatus.className = 'status-value';
                throw error;
            }
        }, 100);
    });

    return appState.initializePromise;
}

// ==========================================
// Image Processing
// ==========================================

async function processImage(imageElement) {
    if (!imageElement) return;

    // Disable controls
    elements.processBtn.disabled = true;
    elements.downloadAllBtn.disabled = true;
    elements.resetBtn.disabled = true;
    elements.loading.classList.add('active');

    try {
        // Get image data
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');

        // Resize to target size
        const targetSize = CONFIG.TARGET_SIZE;
        canvas.width = targetSize;
        canvas.height = targetSize;

        ctx.drawImage(imageElement, 0, 0, targetSize, targetSize);
        const imageData = ctx.getImageData(0, 0, targetSize, targetSize);
        const pixels = imageData.data;

        // Convert to Lab color space
        const labs = [];
        const uniqueLabs = new Map();
        const inverseMap = [];

        for (let i = 0; i < pixels.length; i += 4) {
            const r = pixels[i];
            const g = pixels[i + 1];
            const b = pixels[i + 2];

            const lab = LabColorSpace.rgbToLab(r, g, b);
            const key = `${lab[0].toFixed(2)},${lab[1].toFixed(2)},${lab[2].toFixed(2)}`;

            if (uniqueLabs.has(key)) {
                inverseMap.push(uniqueLabs.get(key));
            } else {
                uniqueLabs.set(key, uniqueLabs.size);
                inverseMap.push(uniqueLabs.size - 1);
                labs.push(lab);
            }
        }

        const uniqueLabArray = Array.from(uniqueLabs.keys()).map(key =>
            key.split(',').map(parseFloat)
        );

        console.log(`Total pixels: ${targetSize * targetSize}`);
        console.log(`Unique colors: ${uniqueLabArray.length}`);
        console.log(`Compression ratio: ${(uniqueLabArray.length / (targetSize * targetSize) * 100).toFixed(2)}%`);

        // Solve color mapping
        const startTime = performance.now();
        const result = appState.solver.solve(uniqueLabArray);
        const endTime = performance.now();

        // Update display
        const totalTime = (endTime - startTime) / 1000;
        updateDisplay(targetSize, result, totalTime, uniqueLabArray.length, targetSize * targetSize);

        // Generate output images
        generateOutputImages(result.params, inverseMap, targetSize, imageElement);

        // Show results
        elements.resultsSection.style.display = 'block';
        appState.results = result;

        // Enable controls
        elements.downloadAllBtn.disabled = false;
        elements.resetBtn.disabled = false;

    } catch (error) {
        console.error('Processing error:', error);
        alert('Processing failed: ' + error.message);
    } finally {
        elements.loading.classList.remove('active');
    }
}

function updateDisplay(size, result, time, uniqueColors, totalPixels) {
    // Update controls
    elements.resolution.textContent = `${size} × ${size}`;
    elements.totalPixels.textContent = totalPixels.toLocaleString();
    elements.processingTime.textContent = result.stats.processingTime;
    elements.avgDeltaE.textContent = result.stats.avgDeltaE;

    // Update table
    elements.tableResolution.textContent = `${size} × ${size}`;
    elements.tableTotalPixels.textContent = totalPixels.toLocaleString();
    elements.tableUniqueColors.textContent = uniqueColors.toLocaleString();
    elements.tableCompressionRatio.textContent = `${(uniqueColors / totalPixels * 100).toFixed(2)}%`;
    elements.tableProcessingTime.textContent = result.stats.processingTime;
    elements.tableAvgDeltaE.textContent = result.stats.avgDeltaE;
    elements.tableHardPixelRatio.textContent = result.stats.hardPixelRatio;
    elements.tableTotalHardPixels.textContent = result.stats.totalHardPixels.toLocaleString();

    // Update metrics
    const pixelsPerMs = totalPixels / (parseFloat(result.stats.processingTime) * 1000);
    elements.speedMetric.textContent = pixelsPerMs.toFixed(2);
    elements.accuracyMetric.textContent = result.stats.avgDeltaE;
    elements.successMetric.textContent = (100 - parseFloat(result.stats.hardPixelRatio)).toFixed(2);
    elements.memoryMetric.textContent = Math.round((performance.memory?.usedJSHeapSize || 0) / 1024 / 1024);
}

function generateOutputImages(params, inverse, size, originalImage) {
    // Map RGB to CMYK (simplified mapping for demonstration)
    const rgbToCmyk = (r, g, b) => {
        let k = 1 - Math.max(r, g, b) / 255;
        let c = (1 - r / 255 - k) / (1 - k) || 0;
        let m = (1 - g / 255 - k) / (1 - k) || 0;
        let y = (1 - b / 255 - k) / (1 - k) || 0;
        return [c, m, y, k];
    };

    const outputSize = size * CONFIG.OUTPUT_SCALE;

    // Generate channel images
    const channels = ['resultC', 'resultM', 'resultY', 'resultK'];

    // Original image
    elements.resultOriginal.src = originalImage.src;

    // Create channel outputs
    channels.forEach((channelId, channelIdx) => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        canvas.width = outputSize;
        canvas.height = outputSize;

        const imageData = ctx.createImageData(outputSize, outputSize);
        const data = imageData.data;

        for (let i = 0; i < size * size; i++) {
            const paramIndex = inverse[i];
            const param = params[paramIndex];

            // Each parameter expands to 6x6 pixels
            const startRow = Math.floor(i / size) * CONFIG.OUTPUT_SCALE;
            const startCol = (i % size) * CONFIG.OUTPUT_SCALE;

            for (let dr = 0; dr < CONFIG.OUTPUT_SCALE; dr++) {
                for (let dc = 0; dc < CONFIG.OUTPUT_SCALE; dc++) {
                    const idx = ((startRow + dr) * outputSize + (startCol + dc)) * 4;

                    // Use parameter to determine intensity
                    const intensity = param ? 0 : 255;

                    data[idx] = intensity;     // R
                    data[idx + 1] = intensity; // G
                    data[idx + 2] = intensity; // B
                    data[idx + 3] = 255;       // A
                }
            }
        }

        ctx.putImageData(imageData, 0, 0);
        elements[channelId].src = canvas.toDataURL('image/png');
    });
}

// ==========================================
// Event Handlers
// ==========================================

function handleFileUpload(file) {
    if (!file) return;

    const reader = new FileReader();

    reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
            elements.imagePreview.src = e.target.result;
            elements.previewContainer.style.display = 'block';
            elements.processBtn.disabled = false;

            // Update basic info
            const width = img.width;
            const height = img.height;
            elements.resolution.textContent = `${width} × ${height}`;
            elements.totalPixels.textContent = (width * height).toLocaleString();
        };
        img.src = e.target.result;
    };

    reader.readAsDataURL(file);
}

function handleDragOver(e) {
    e.preventDefault();
    elements.uploadArea.classList.add('dragover');
}

function handleDragLeave(e) {
    e.preventDefault();
    elements.uploadArea.classList.remove('dragover');
}

function handleDrop(e) {
    e.preventDefault();
    elements.uploadArea.classList.remove('dragover');

    const file = e.dataTransfer.files[0];
    if (file && file.type.startsWith('image/')) {
        handleFileUpload(file);
    }
}

async function handleProcess() {
    await initializeSolver();
    await processImage(elements.imagePreview);
}

function handleReset() {
    elements.previewContainer.style.display = 'none';
    elements.resultsSection.style.display = 'none';
    elements.processBtn.disabled = true;
    elements.downloadAllBtn.disabled = true;
    elements.resetBtn.disabled = true;
    elements.imageInput.value = '';
    appState.results = null;
}

function handleDownloadAll() {
    if (!appState.results) return;

    const channels = [
        { id: 'resultC', name: 'Cyan' },
        { id: 'resultM', name: 'Magenta' },
        { id: 'resultY', name: 'Yellow' },
        { id: 'resultK', name: 'Black' }
    ];

    channels.forEach(channel => {
        const img = document.getElementById(channel.id);
        const link = document.createElement('a');
        link.download = `${channel.name}_channel.png`;
        link.href = img.src;
        link.click();
    });
}

// ==========================================
// Event Listeners
// ==========================================

// Upload events
elements.uploadArea.addEventListener('click', () => elements.imageInput.click());
elements.imageInput.addEventListener('change', (e) => handleFileUpload(e.target.files[0]));
elements.uploadArea.addEventListener('dragover', handleDragOver);
elements.uploadArea.addEventListener('dragleave', handleDragLeave);
elements.uploadArea.addEventListener('drop', handleDrop);

// Button events
elements.processBtn.addEventListener('click', handleProcess);
elements.resetBtn.addEventListener('click', handleReset);
elements.downloadAllBtn.addEventListener('click', handleDownloadAll);

// Prevent default drag behaviors
document.addEventListener('dragover', (e) => e.preventDefault());
document.addEventListener('drop', (e) => e.preventDefault());

// ==========================================
// Startup
// ==========================================

console.log('Pixel-Level Reverse Design System initialized');
console.log('System ready to process images.');
