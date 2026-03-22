var pixelSizeSlider = document.getElementById("pixelSize");
var pixelSizeVal = document.getElementById("pixelSizeVal");
var colorCountSlider = document.getElementById("colorCount");
var colorCountVal = document.getElementById("colorCountVal");
var fileInput = document.getElementById("fileInput");
var dropzone = document.getElementById("dropzone");
var previewArea = document.getElementById("previewArea");
var originalImg = document.getElementById("originalImg");
var outputCanvas = document.getElementById("outputCanvas");
var workCanvas = document.getElementById("workCanvas");
var statusEl = document.getElementById("status");
var paletteGrid = document.getElementById("paletteGrid");

var currentImage = null;
var selectedPalette = null;

var PALETTES = [
    { name: "Original", colors: null },
    { name: "Game Boy", colors: ["#0f380f", "#306230", "#8bac0f", "#9bbc0f"] },
    { name: "NES", colors: ["#000000", "#fcfcfc", "#f8f8f8", "#bcbcbc", "#7c7c7c", "#fc0000", "#d82800", "#943800", "#fc7460", "#fc9838", "#f8b800", "#80d010", "#00a844", "#008888", "#004058", "#000088", "#0000bc", "#0028fc", "#0078f8", "#3cbcfc", "#00b8f8", "#78f8f8", "#b8f818", "#58d854", "#58f898", "#00e8d8", "#787878", "#d800cc", "#9878f8", "#f878f8", "#fca044", "#fce0a8"] },
    { name: "Pico-8", colors: ["#000000", "#1d2b53", "#7e2553", "#008751", "#ab5236", "#5f574f", "#c2c3c7", "#fff1e8", "#ff004d", "#ffa300", "#ffec27", "#00e436", "#29adff", "#83769c", "#ff77a8", "#ffccaa"] },
    { name: "Mono", colors: ["#000000", "#333333", "#666666", "#999999", "#cccccc", "#ffffff"] },
    { name: "Matrix", colors: ["#000000", "#003300", "#006600", "#009900", "#00cc00", "#00ff00", "#00ff41", "#ccffcc"] },
    { name: "Cyber", colors: ["#0d0d12", "#111118", "#e8ff57", "#00d9ff", "#ff4d6d", "#b87cff", "#f0f0f5"] },
];

PALETTES.forEach(function (pal, i) {
    var btn = document.createElement("button");
    btn.className = "pal-btn" + (i === 0 ? " active" : "");
    btn.title = pal.name;
    if (pal.colors === null) {
        btn.style.background = "linear-gradient(135deg, #e8ff57, #00d9ff, #ff4d6d)";
    } else {
        var grad = pal.colors.slice(0, 4).join(", ");
        var stops = pal.colors.slice(0, 4).map(function (c, j, arr) {
            return c + " " + (j / arr.length * 100) + "% " + ((j + 1) / arr.length * 100) + "%";
        }).join(", ");
        btn.style.background = "linear-gradient(to right, " + stops + ")";
    }
    btn.addEventListener("click", function () {
        document.querySelectorAll(".pal-btn").forEach(function (b) { b.classList.remove("active"); });
        btn.classList.add("active");
        selectedPalette = pal.colors;
        if (currentImage) renderPixelArt();
    });
    paletteGrid.appendChild(btn);
});

pixelSizeSlider.addEventListener("input", function () {
    pixelSizeVal.textContent = this.value + "px";
    if (currentImage) renderPixelArt();
});

colorCountSlider.addEventListener("input", function () {
    colorCountVal.textContent = this.value === "0" ? "Toutes" : this.value;
    if (currentImage) renderPixelArt();
});

fileInput.addEventListener("change", function (e) {
    if (e.target.files[0]) loadImage(e.target.files[0]);
});

dropzone.addEventListener("dragover", function (e) { e.preventDefault(); dropzone.classList.add("drag"); });
dropzone.addEventListener("dragleave", function () { dropzone.classList.remove("drag"); });
dropzone.addEventListener("drop", function (e) {
    e.preventDefault();
    dropzone.classList.remove("drag");
    if (e.dataTransfer.files[0]) loadImage(e.dataTransfer.files[0]);
});

function loadImage(file) {
    var reader = new FileReader();
    reader.onload = function (e) {
        var img = new Image();
        img.onload = function () {
            currentImage = img;
            originalImg.src = e.target.result;
            previewArea.classList.add("visible");
            renderPixelArt();
        };
        img.src = e.target.result;
    };
    reader.readAsDataURL(file);
}

function renderPixelArt() {
    if (!currentImage) return;

    var pixelSize = parseInt(pixelSizeSlider.value);
    var maxColors = parseInt(colorCountSlider.value);

    var ctx = workCanvas.getContext("2d");
    var octx = outputCanvas.getContext("2d");

    var w = Math.floor(currentImage.width / pixelSize);
    var h = Math.floor(currentImage.height / pixelSize);

    workCanvas.width = w;
    workCanvas.height = h;

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(currentImage, 0, 0, w, h);

    var imageData = ctx.getImageData(0, 0, w, h);
    var data = imageData.data;

    if (selectedPalette && selectedPalette.length > 0) {
        var palRGB = selectedPalette.map(hexToRgb);
        for (var i = 0; i < data.length; i += 4) {
            var nearest = findNearest(data[i], data[i + 1], data[i + 2], palRGB);
            data[i] = nearest[0];
            data[i + 1] = nearest[1];
            data[i + 2] = nearest[2];
        }
        ctx.putImageData(imageData, 0, 0);
    }

    outputCanvas.width = currentImage.width;
    outputCanvas.height = currentImage.height;
    octx.imageSmoothingEnabled = false;
    octx.drawImage(workCanvas, 0, 0, currentImage.width, currentImage.height);

    var ratio = Math.round(currentImage.width / w);
    setStatus("✓ " + w + "×" + h + " blocs · " + pixelSize + "px · " + currentImage.width + "×" + currentImage.height + "px final", true);
}

function hexToRgb(hex) {
    var r = parseInt(hex.slice(1, 3), 16);
    var g = parseInt(hex.slice(3, 5), 16);
    var b = parseInt(hex.slice(5, 7), 16);
    return [r, g, b];
}

function findNearest(r, g, b, palette) {
    var best = palette[0];
    var bestDist = Infinity;
    for (var i = 0; i < palette.length; i++) {
        var dr = r - palette[i][0];
        var dg = g - palette[i][1];
        var db = b - palette[i][2];
        var dist = dr * dr + dg * dg + db * db;
        if (dist < bestDist) { bestDist = dist; best = palette[i]; }
    }
    return best;
}

function downloadResult() {
    if (!currentImage) return;
    var link = document.createElement("a");
    link.download = "pixel-art.png";
    link.href = outputCanvas.toDataURL("image/png");
    link.click();
    setStatus("↓ Téléchargement en cours...", true);
}

function resetAll() {
    currentImage = null;
    previewArea.classList.remove("visible");
    fileInput.value = "";
    statusEl.textContent = "";
    statusEl.className = "status";
}

function setStatus(msg, ok) {
    statusEl.textContent = msg;
    statusEl.className = "status" + (ok ? " ok" : "");
}