
// Game Configuration
const levels = {
  1: {
    rows: 3,
    cols: 3,
    numberRange: [0, 3],
    shapeColors: ["#ff6b6b"],
    colors: ["#ff6b6b"],
    name: "Level 1: 3×3 Grid",
    colorCount: 1,
  },
  2: {
    rows: 3,
    cols: 4,
    numberRange: [0, 5],
    shapeColors: ["#4d96ff"],
    colors: ["#4d96ff"],
    name: "Level 2: 3×4 Grid",
    colorCount: 1,
  },
  3: {
    rows: 4,
    cols: 4,
    numberRange: [0, 8],
    shapeColors: ["#ff6b6b", "#4d96ff", "#ffd93d"],
    colors: ["#ff6b6b", "#4d96ff", "#ffd93d"],
    name: "Level 3: 4×4 Grid",
    colorCount: 3,
  },
  4: {
    rows: 5,
    cols: 5,
    numberRange: [0, 15],
    shapeColors: ["#6bcf7f", "#ff6b6b", "#4d96ff"],
    colors: ["#6bcf7f", "#ff6b6b", "#4d96ff"],
    name: "Level 4: 5×5 Grid",
    colorCount: 3,
  },
  5: {
    rows: 5,
    cols: 6,
    numberRange: [0, 19],
    shapeColors: [
      "#ff6b6b",
      "#4d96ff",
      "#6bcf7f",
      "#ffd93d",
      "#9d65c9",
      "#ff9a3d",
      "#ff7bb3",
      "#5cdbd3",
    ],
    colors: [
      "#ff6b6b",
      "#4d96ff",
      "#6bcf7f",
      "#ffd93d",
      "#9d65c9",
      "#ff9a3d",
      "#ff7bb3",
      "#5cdbd3",
      "#a57c5c",
    ],
    name: "Level 5: 5×6 Grid",
    colorCount: 8,
  },
};

// Game State
class GridGame {
  constructor() {
    this.currentLevel = 1;
    this.grid = [];
    this.selectedNumber = null;
    this.selectedCell = null;
    this.arrows = [];
    this.currentArrow = null;
    this.isDrawing = false;
    this.cellPositions = [];
    this.canvasSize = { width: 0, height: 0 };

    // DOM Elements
    this.appContainer = document.querySelector(".app-container");
    this.levelSelector = document.getElementById("level-selector");
    this.gameScreen = document.getElementById("game-screen");
    this.gridContainer = document.getElementById("grid-container");
    this.gridSection = document.getElementById("grid-section");
    this.canvas = document.getElementById("grid-canvas");
    this.ctx = this.canvas.getContext("2d");

    this.init();

    // Listen for window resize to maintain layout and canvas sync
    window.addEventListener(
      "resize",
      this.debounce(() => {
        if (this.gameScreen.classList.contains("active")) {
          this.resizeCanvas();
          this.calculateCellPositions();
          this.drawAllArrows();
        }
      }, 100)
    );
  }

  init() {
    this.setupEventListeners();
    this.setupCanvas();
    this.updateLevelInfo();
  }

  setupEventListeners() {
    // Level selection
    document.querySelectorAll(".level-card").forEach((card) => {
      card.addEventListener("click", (e) => {
        const level = parseInt(e.currentTarget.dataset.level);
        this.startLevel(level);
      });
    });

    // Game controls
    document.getElementById("back-to-levels").addEventListener("click", () => {
      this.showLevelSelector();
    });

    document.getElementById("reset-grid").addEventListener("click", () => {
      this.generateGrid();
      this.renderGrid();
      this.resetArrows();
      this.clearSelection();
      this.showFeedback("New grid generated! Select a number to begin.");
    });

    document.getElementById("clear-selection").addEventListener("click", () => {
      this.clearSelection();
    });

    document.getElementById("reset-arrows").addEventListener("click", () => {
      this.resetArrows();
      this.showFeedback("Arrows cleared. Draw again!");
    });

    document.getElementById("check-arrows").addEventListener("click", () => {
      this.checkArrows();
    });

    document.getElementById("auto-draw").addEventListener("click", () => {
      this.autoDrawDemo();
    });

    // Grid event listeners will be added in renderGrid
  }

  setupCanvas() {
    // Canvas will be resized when grid is rendered
    this.ctx.lineWidth = 4;
    this.ctx.lineCap = "round";
    this.ctx.lineJoin = "round";
  }

  resizeCanvas() {
    const sectionRect = this.gridSection.getBoundingClientRect();
    this.canvas.width = sectionRect.width;
    this.canvas.height = sectionRect.height;
    this.canvasSize.width = sectionRect.width;
    this.canvasSize.height = sectionRect.height;

    // CRITICAL: Resizing canvas resets context state. Must re-apply styles.
    this.setupCanvas();
  }

  // Helper to prevent excessive re-renders during resize
  debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
      const later = () => {
        clearTimeout(timeout);
        func(...args);
      };
      clearTimeout(timeout);
      timeout = setTimeout(later, wait);
    };
  }

  startLevel(level) {
    this.currentLevel = level;
    this.appContainer.classList.add("game-mode");

    // Add level-specific class for targeted styling
    this.appContainer.classList.forEach((className) => {
      if (className.startsWith("level-")) {
        this.appContainer.classList.remove(className);
      }
    });
    this.appContainer.classList.add(`level-${level}`);

    // Switch screens
    this.levelSelector.classList.remove("active");
    this.gameScreen.classList.add("active");

    this.generateGrid();
    this.renderGrid();
    this.resetArrows();
    this.clearSelection();
    this.updateLevelInfo();

    this.showFeedback(
      `Level ${level} started! Instructor: click any number in the grid.`
    );
  }

  showLevelSelector() {
    this.appContainer.classList.remove("game-mode");
    this.levelSelector.classList.add("active");
    this.gameScreen.classList.remove("active");
  }

  updateLevelInfo() {
    // Obsolete UI elements: current-level, colors-count, number-range were deleted
  }

  generateGrid() {
    const config = levels[this.currentLevel];
    this.grid = [];

    // Calculate number of number cells needed
    const numberCellsNeeded = (config.rows - 1) * (config.cols - 1);
    const [min, max] = config.numberRange;

    // Generate unique numbers for this grid
    const availableNumbers = [];
    for (let i = min; i <= max; i++) {
      availableNumbers.push(i);
    }

    // Shuffle the numbers
    this.shuffleArray(availableNumbers);

    // Take only as many numbers as we need
    const gridNumbers = availableNumbers.slice(0, numberCellsNeeded);

    // Pre-generate pool of unique shape/color combinations for the headers
    // Header cells are (row 0, col 1...cols-1) and (col 0, row 1...rows-1)
    const headerCellsCount = config.rows - 1 + (config.cols - 1);
    const headerPool = [];
    const baseShapes = [
      "circle",
      "square",
      "triangle",
      "star",
      "heart",
      "diamond",
    ];
    const colors = config.shapeColors;

    if (this.currentLevel <= 2) {
      // Level 1-2: Unique shapes, single color
      const shuffledShapes = this.shuffleArray([...baseShapes]);
      for (let i = 0; i < headerCellsCount; i++) {
        headerPool.push({
          shape: shuffledShapes[i % shuffledShapes.length],
          color: colors[0],
        });
      }
    } else {
      // Level 3+: Unique (Shape, Color) pairs
      const allPossiblePairs = [];
      for (const shape of baseShapes) {
        for (const color of colors) {
          allPossiblePairs.push({ shape, color });
        }
      }
      this.shuffleArray(allPossiblePairs);
      for (let i = 0; i < headerCellsCount; i++) {
        headerPool.push(allPossiblePairs[i % allPossiblePairs.length]);
      }
    }

    let numberIndex = 0;
    let headerIndex = 0;

    for (let row = 0; row < config.rows; row++) {
      this.grid[row] = [];
      for (let col = 0; col < config.cols; col++) {
        // Cell (1,1) is always empty
        if (row === 0 && col === 0) {
          this.grid[row][col] = {
            type: "empty",
            content: "",
            row: row,
            col: col,
          };
        }
        // First row or first column (except 0,0) - shapes
        else if (row === 0 || col === 0) {
          const item = headerPool[headerIndex++];
          this.grid[row][col] = {
            type: "shape",
            shape: item.shape,
            color: item.color,
            row: row,
            col: col,
            content: this.getShapeIcon(item.shape),
          };
        }
        // Rest of cells - numbers (UNIQUE in this grid)
        else {
          const number = gridNumbers[numberIndex];
          numberIndex++;
          this.grid[row][col] = {
            type: "number",
            value: number,
            row: row,
            col: col,
            content: number.toString(),
          };
        }
      }
    }
  }

  shuffleArray(array) {
    for (let i = array.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [array[i], array[j]] = [array[j], array[i]];
    }
    return array;
  }

  getRandomShapeColor(config) {
    const colors = config.shapeColors;
    return colors[Math.floor(Math.random() * colors.length)];
  }

  getRandomShape() {
    const shapes = ["circle", "square", "triangle", "star", "heart", "diamond"];
    return shapes[Math.floor(Math.random() * shapes.length)];
  }

  getShapeIcon(shape) {
    const icons = {
      circle: "●",
      square: "■",
      triangle: "▲",
      star: "★",
      heart: "♥",
      diamond: "◆",
    };
    return icons[shape] || "●";
  }

  getColorName(hex) {
    if (!hex) return "unknown";
    const colorNames = {
      "#ff6b6b": "Red",
      "#4d96ff": "Blue",
      "#6bcf7f": "Green",
      "#ffd93d": "Yellow",
      "#9d65c9": "Purple",
      "#ff9a3d": "Orange",
      "#ff7bb3": "Pink",
      "#5cdbd3": "Cyan",
      "#a57c5c": "Brown",
    };
    return colorNames[hex.toLowerCase()] || hex;
  }

  renderGrid() {
    const config = levels[this.currentLevel];
    this.gridContainer.innerHTML = "";

    // Set grid template
    this.gridContainer.style.gridTemplateColumns = `repeat(${config.cols}, 1fr)`;
    this.gridContainer.style.gridTemplateRows = `repeat(${config.rows}, 1fr)`;

    // Create cells
    for (let row = 0; row < config.rows; row++) {
      for (let col = 0; col < config.cols; col++) {
        const cell = this.grid[row][col];
        const cellElement = document.createElement("div");
        cellElement.className = `cell ${cell.type}`;
        cellElement.dataset.row = row;
        cellElement.dataset.col = col;
        cellElement.textContent = cell.content;

        // Style based on cell type
        if (cell.type === "empty") {
          cellElement.innerHTML = '<i class="fas fa-times"></i>';
          cellElement.style.color = "#ccc";
        } else if (cell.type === "shape") {
          cellElement.style.color = cell.color;
          cellElement.style.borderColor = cell.color;
          cellElement.style.backgroundColor = this.hexToRgba(cell.color, 0.1);
        } else if (cell.type === "number") {
          cellElement.addEventListener("click", (e) =>
            this.selectNumber(cell, e)
          );
          cellElement.addEventListener("mousedown", (e) =>
            this.startDrawingFromCell(cell, e)
          );
          cellElement.addEventListener("touchstart", (e) =>
            this.startDrawingFromCellTouch(cell, e)
          );
        }

        this.gridContainer.appendChild(cellElement);
      }
    }

    // Resize canvas after grid is rendered
    setTimeout(() => {
      this.resizeCanvas();
      this.calculateCellPositions();
      this.drawAllArrows();
    }, 50);
  }

  calculateCellPositions() {
    const cells = document.querySelectorAll(".cell");
    const sectionRect = this.gridSection.getBoundingClientRect();
    this.cellPositions = {};

    cells.forEach((cell) => {
      const row = parseInt(cell.dataset.row);
      const col = parseInt(cell.dataset.col);
      const rect = cell.getBoundingClientRect();

      this.cellPositions[`${row},${col}`] = {
        centerX: rect.left + rect.width / 2 - sectionRect.left,
        centerY: rect.top + rect.height / 2 - sectionRect.top,
        left: rect.left - sectionRect.left,
        top: rect.top - sectionRect.top,
        right: rect.right - sectionRect.left,
        bottom: rect.bottom - sectionRect.top,
        width: rect.width,
        height: rect.height,
      };
    });
  }

  hexToRgba(hex, alpha) {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  selectNumber(cell, event) {
    if (event) event.stopPropagation();

    // If clicking the same cell, just return (or you could allow resetting)
    if (
      this.selectedCell &&
      this.selectedCell.row === cell.row &&
      this.selectedCell.col === cell.col
    ) {
      return;
    }

    // Clear previous selection
    this.clearSelection();

    // Set new selection
    this.selectedNumber = cell.value;
    this.selectedCell = cell;

    const cellElement = document.querySelector(
      `.cell[data-row="${cell.row}"][data-col="${cell.col}"]`
    );
    cellElement.classList.add("selected");

    this.showFeedback(
      `Number ${cell.value} selected! Kid: click and drag from this number to draw arrows.`
    );

    // Enable drawing
    this.enableDrawing();
  }

  clearSelection() {
    // Remove selection from any previously selected cell
    if (this.selectedCell) {
      const prevElement = document.querySelector(
        `.cell[data-row="${this.selectedCell.row}"][data-col="${this.selectedCell.col}"]`
      );
      if (prevElement) prevElement.classList.remove("selected");
    }

    this.selectedNumber = null;
    this.selectedCell = null;

    const checkArrowsElement = document.getElementById("check-arrows");
    if (checkArrowsElement) checkArrowsElement.disabled = true;

    // Disable drawing
    this.disableDrawing();
    this.showFeedback(
      "Selection cleared. Instructor: click any number to select."
    );
  }

  enableDrawing() {
    const checkArrowsElement = document.getElementById("check-arrows");
    if (checkArrowsElement) checkArrowsElement.disabled = false;
    if (checkArrowsElement) checkArrowsElement.disabled = false;

    // Add drawing event listeners to the canvas
    this.canvas.style.pointerEvents = "auto";
    this.canvas.style.cursor = "crosshair";

    // Add event listeners for drawing
    this.canvas.addEventListener("mousedown", (e) => this.startDrawing(e));
    this.canvas.addEventListener("mousemove", (e) => this.draw(e));
    this.canvas.addEventListener("mouseup", () => this.stopDrawing());
    this.canvas.addEventListener("mouseleave", () => this.cancelDrawing());

    // Touch events for mobile
    this.canvas.addEventListener("touchstart", (e) =>
      this.startDrawingTouch(e)
    );
    this.canvas.addEventListener("touchmove", (e) => this.drawTouch(e));
    this.canvas.addEventListener("touchend", () => this.stopDrawing());

    // Prevent default touch behavior
    this.canvas.addEventListener("touchstart", (e) => e.preventDefault());
    this.canvas.addEventListener("touchmove", (e) => e.preventDefault());
  }

  disableDrawing() {
    this.canvas.style.pointerEvents = "none";
    this.canvas.style.cursor = "default";
    // Drawing mode visual indicator removed from HTML

    // Remove event listeners
    this.canvas.removeEventListener("mousedown", (e) => this.startDrawing(e));
    this.canvas.removeEventListener("mousemove", (e) => this.draw(e));
    this.canvas.removeEventListener("mouseup", () => this.stopDrawing());
    this.canvas.removeEventListener("mouseleave", () => this.cancelDrawing());

    this.canvas.removeEventListener("touchstart", (e) =>
      this.startDrawingTouch(e)
    );
    this.canvas.removeEventListener("touchmove", (e) => this.drawTouch(e));
    this.canvas.removeEventListener("touchend", () => this.stopDrawing());
  }

  startDrawingFromCell(cell, event) {
    if (cell.type !== "number") return;

    // Select the cell first
    this.selectNumber(cell, event);

    // Start drawing from the cell center
    const cellPos = this.cellPositions[`${cell.row},${cell.col}`];
    if (!cellPos) return;

    const startX = cellPos.centerX;
    const startY = cellPos.centerY;

    this.isDrawing = true;
    this.currentArrow = {
      startX: startX,
      startY: startY,
      points: [{ x: startX, y: startY }],
      color: this.getRandomArrowColor(),
      startRow: cell.row,
      startCol: cell.col,
    };

    event.preventDefault();
    event.stopPropagation();
  }

  startDrawingFromCellTouch(cell, event) {
    if (cell.type !== "number") return;

    // Select the cell first
    this.selectNumber(cell, event);

    // Start drawing from the cell center
    const cellPos = this.cellPositions[`${cell.row},${cell.col}`];
    if (!cellPos) return;

    const startX = cellPos.centerX;
    const startY = cellPos.centerY;

    this.isDrawing = true;
    this.currentArrow = {
      startX: startX,
      startY: startY,
      points: [{ x: startX, y: startY }],
      color: this.getRandomArrowColor(),
      startRow: cell.row,
      startCol: cell.col,
    };

    event.preventDefault();
    event.stopPropagation();
  }

  startDrawing(event) {
    if (!this.selectedCell || this.isDrawing) return;

    const rect = this.canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;

    // Check if starting near selected cell
    const cellPos =
      this.cellPositions[`${this.selectedCell.row},${this.selectedCell.col}`];
    if (!cellPos) return;

    const distance = Math.sqrt(
      (x - cellPos.centerX) ** 2 + (y - cellPos.centerY) ** 2
    );
    if (distance > 40) return; // Not starting from the selected cell

    this.isDrawing = true;
    this.currentArrow = {
      startX: cellPos.centerX,
      startY: cellPos.centerY,
      points: [
        { x: cellPos.centerX, y: cellPos.centerY },
        { x, y },
      ],
      color: this.getRandomArrowColor(),
      startRow: this.selectedCell.row,
      startCol: this.selectedCell.col,
    };

    this.drawAllArrows();
  }

  startDrawingTouch(event) {
    if (!this.selectedCell || this.isDrawing) return;

    const touch = event.touches[0];
    const rect = this.canvas.getBoundingClientRect();
    const x = touch.clientX - rect.left;
    const y = touch.clientY - rect.top;

    // Check if starting near selected cell
    const cellPos =
      this.cellPositions[`${this.selectedCell.row},${this.selectedCell.col}`];
    if (!cellPos) return;

    const distance = Math.sqrt(
      (x - cellPos.centerX) ** 2 + (y - cellPos.centerY) ** 2
    );
    if (distance > 40) return;

    this.isDrawing = true;
    this.currentArrow = {
      startX: cellPos.centerX,
      startY: cellPos.centerY,
      points: [
        { x: cellPos.centerX, y: cellPos.centerY },
        { x, y },
      ],
      color: this.getRandomArrowColor(),
      startRow: this.selectedCell.row,
      startCol: this.selectedCell.col,
    };

    this.drawAllArrows();
  }

  draw(event) {
    if (!this.isDrawing || !this.currentArrow) return;

    const rect = this.canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;

    this.currentArrow.points.push({ x, y });
    this.drawAllArrows();
  }

  drawTouch(event) {
    if (!this.isDrawing || !this.currentArrow) return;
    event.preventDefault();

    const touch = event.touches[0];
    const rect = this.canvas.getBoundingClientRect();
    const x = touch.clientX - rect.left;
    const y = touch.clientY - rect.top;

    this.currentArrow.points.push({ x, y });
    this.drawAllArrows();
  }

  stopDrawing() {
    if (!this.isDrawing || !this.currentArrow) return;

    this.isDrawing = false;

    // Get the last point
    const lastPoint =
      this.currentArrow.points[this.currentArrow.points.length - 1];

    // Check if arrow ends near a shape cell
    let targetCell = null;
    let minDistance = Infinity;

    // Check all shape cells
    for (let row = 0; row < this.grid.length; row++) {
      for (let col = 0; col < this.grid[row].length; col++) {
        if (
          this.grid[row][col].type === "shape" &&
          (row === 0 || col === 0) &&
          !(row === 0 && col === 0)
        ) {
          const cellPos = this.cellPositions[`${row},${col}`];
          if (!cellPos) continue;

          const distance = Math.sqrt(
            (lastPoint.x - cellPos.centerX) ** 2 +
              (lastPoint.y - cellPos.centerY) ** 2
          );

          if (distance < 40 && distance < minDistance) {
            minDistance = distance;
            targetCell = { row, col };
          }
        }
      }
      if (targetCell) break;
    }

    if (targetCell) {
      // Arrow ends near a shape
      this.currentArrow.targetRow = targetCell.row;
      this.currentArrow.targetCol = targetCell.col;
      this.currentArrow.endX =
        this.cellPositions[`${targetCell.row},${targetCell.col}`].centerX;
      this.currentArrow.endY =
        this.cellPositions[`${targetCell.row},${targetCell.col}`].centerY;

      // Snap to center
      this.currentArrow.points[this.currentArrow.points.length - 1] = {
        x: this.currentArrow.endX,
        y: this.currentArrow.endY,
      };

      this.arrows.push(this.currentArrow);
      // updateArrowsStatus() call removed as element is gone from HTML

      // Check if this is a valid arrow (from selected number to correct shape)
      const isValid = this.isValidArrow(this.currentArrow);

      if (isValid) {
        this.showFeedback(
          `Great! Arrow drawn to ${
            this.grid[targetCell.row][targetCell.col].content
          }. Draw the second arrow!`
        );

        // Highlight the target shape
        const targetElement = document.querySelector(
          `.cell[data-row="${targetCell.row}"][data-col="${targetCell.col}"]`
        );
        if (targetElement) {
          targetElement.classList.add("target");
          setTimeout(() => targetElement.classList.remove("target"), 2000);
        }

        // Check if we have both arrows
        if (this.arrows.length === 2) {
          this.checkArrows();
        }
      } else {
        this.showFeedback(
          "This arrow doesn't connect to the correct shape. Try again!"
        );
        this.arrows.pop(); // Remove invalid arrow
      }
    } else {
      this.showFeedback("Arrow didn't reach a shape. Try again!");
    }

    this.currentArrow = null;
    this.drawAllArrows();
  }

  isValidArrow(arrow) {
    if (!this.selectedCell) return false;

    const targetRowCell = this.grid[0][this.selectedCell.col];
    const targetColCell = this.grid[this.selectedCell.row][0];

    // Check if arrow goes from selected cell to one of the target shapes
    if (
      arrow.startRow === this.selectedCell.row &&
      arrow.startCol === this.selectedCell.col
    ) {
      if (
        arrow.targetRow === targetRowCell.row &&
        arrow.targetCol === targetRowCell.col
      ) {
        return true;
      }
      if (
        arrow.targetRow === targetColCell.row &&
        arrow.targetCol === targetColCell.col
      ) {
        return true;
      }
    }

    return false;
  }

  cancelDrawing() {
    if (this.isDrawing) {
      this.isDrawing = false;
      this.currentArrow = null;
      this.drawAllArrows();
    }
  }

  drawAllArrows() {
    // Clear canvas
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    // Draw completed arrows
    this.arrows.forEach((arrow) => {
      if (arrow.points.length < 2) return;

      this.ctx.beginPath();
      this.ctx.moveTo(arrow.points[0].x, arrow.points[0].y);

      // Draw smooth curve through points
      for (let i = 1; i < arrow.points.length; i++) {
        this.ctx.lineTo(arrow.points[i].x, arrow.points[i].y);
      }

      this.ctx.strokeStyle = arrow.color;
      this.ctx.lineWidth = 4;
      this.ctx.stroke();

      // Draw arrowhead
      if (arrow.points.length > 1) {
        this.drawArrowhead(
          arrow.points[arrow.points.length - 2],
          arrow.points[arrow.points.length - 1],
          arrow.color
        );
      }

      // Draw start circle
      this.ctx.beginPath();
      this.ctx.arc(arrow.startX, arrow.startY, 6, 0, Math.PI * 2);
      this.ctx.fillStyle = arrow.color;
      this.ctx.fill();
    });

    // Draw current arrow being drawn
    if (this.currentArrow && this.currentArrow.points.length > 1) {
      this.ctx.beginPath();
      this.ctx.moveTo(
        this.currentArrow.points[0].x,
        this.currentArrow.points[0].y
      );

      for (let i = 1; i < this.currentArrow.points.length; i++) {
        this.ctx.lineTo(
          this.currentArrow.points[i].x,
          this.currentArrow.points[i].y
        );
      }

      this.ctx.strokeStyle = this.currentArrow.color;
      this.ctx.lineWidth = 4;
      this.ctx.stroke();

      // Draw temporary arrowhead
      if (this.currentArrow.points.length > 1) {
        this.drawArrowhead(
          this.currentArrow.points[this.currentArrow.points.length - 2],
          this.currentArrow.points[this.currentArrow.points.length - 1],
          this.currentArrow.color
        );
      }

      // Draw start circle
      this.ctx.beginPath();
      this.ctx.arc(
        this.currentArrow.startX,
        this.currentArrow.startY,
        6,
        0,
        Math.PI * 2
      );
      this.ctx.fillStyle = this.currentArrow.color;
      this.ctx.fill();
    }
  }

  drawArrowhead(from, to, color) {
    const headlen = 15;
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const angle = Math.atan2(dy, dx);

    this.ctx.save();
    this.ctx.translate(to.x, to.y);
    this.ctx.rotate(angle);

    this.ctx.beginPath();
    this.ctx.moveTo(0, 0);
    this.ctx.lineTo(-headlen, -headlen / 2);
    this.ctx.lineTo(-headlen, headlen / 2);
    this.ctx.closePath();
    this.ctx.fillStyle = color;
    this.ctx.fill();

    this.ctx.restore();
  }

  getRandomArrowColor() {
    const colors = [
      "#FF5252",
      "#FF4081",
      "#E040FB",
      "#7C4DFF",
      "#536DFE",
      "#448AFF",
      "#40C4FF",
      "#18FFFF",
      "#64FFDA",
      "#69F0AE",
      "#B2FF59",
      "#EEFF41",
      "#FFFF00",
      "#FFD740",
      "#FFAB40",
      "#FF6E40",
    ];
    return colors[Math.floor(Math.random() * colors.length)];
  }

  // updateArrowsStatus() removed as element is gone from HTML

  checkArrows() {
    if (!this.selectedCell || this.arrows.length < 2) {
      this.showFeedback("You need to draw 2 arrows first!");
      return;
    }

    const targetRowCell = this.grid[0][this.selectedCell.col];
    const targetColCell = this.grid[this.selectedCell.row][0];

    let rowArrowFound = false;
    let colArrowFound = false;

    this.arrows.forEach((arrow) => {
      if (
        arrow.targetRow === targetRowCell.row &&
        arrow.targetCol === targetRowCell.col
      ) {
        rowArrowFound = true;
      }
      if (
        arrow.targetRow === targetColCell.row &&
        arrow.targetCol === targetColCell.col
      ) {
        colArrowFound = true;
      }
    });

    if (rowArrowFound && colArrowFound) {
      this.showFeedback("Congratulations! Both arrows are correct! 🎉", true);

      // Visual celebration
      this.celebrate();

      // Disable drawing until new number is selected
      this.disableDrawing();
      const checkArrowsElement = document.getElementById("check-arrows");
      if (checkArrowsElement) checkArrowsElement.disabled = true;
    } else {
      this.showFeedback(
        "Not quite right. " +
          (rowArrowFound
            ? "Row arrow is correct! "
            : "Row arrow is missing or wrong. ") +
          (colArrowFound
            ? "Column arrow is correct!"
            : "Column arrow is missing or wrong.")
      );

      // Highlight correct shapes
      this.highlightCorrectShapes();
    }
  }

  celebrate() {
    // Add celebration effects
    const cells = document.querySelectorAll(".cell");
    cells.forEach((cell) => {
      cell.style.transition = "all 0.5s ease";
    });

    // Pulsing effect on shapes
    const shapes = document.querySelectorAll(".cell.shape");
    shapes.forEach((shape) => {
      shape.style.animation = "pulse 0.5s 3";
    });

    // Success flash animation on game area
    document.querySelector(".game-area").classList.add("success-flash");
    setTimeout(() => {
      document.querySelector(".game-area").classList.remove("success-flash");
    }, 2000);

    // Confetti effect
    this.createConfetti();
  }

  createConfetti() {
    const colors = [
      "#FF5252",
      "#FF4081",
      "#E040FB",
      "#7C4DFF",
      "#536DFE",
      "#448AFF",
    ];

    for (let i = 0; i < 50; i++) {
      const confetti = document.createElement("div");
      confetti.className = "confetti";
      confetti.style.position = "fixed";
      confetti.style.width = "10px";
      confetti.style.height = "10px";
      confetti.style.backgroundColor =
        colors[Math.floor(Math.random() * colors.length)];
      confetti.style.borderRadius = "50%";
      confetti.style.left = `${Math.random() * 100}vw`;
      confetti.style.top = "-20px";
      confetti.style.zIndex = "1000";
      confetti.style.pointerEvents = "none";

      document.body.appendChild(confetti);

      // Animation
      const animation = confetti.animate(
        [
          { transform: "translateY(0) rotate(0deg)", opacity: 1 },
          {
            transform: `translateY(${window.innerHeight + 20}px) rotate(${
              360 + Math.random() * 360
            }deg)`,
            opacity: 0,
          },
        ],
        {
          duration: 2000 + Math.random() * 2000,
          easing: "cubic-bezier(0.215, 0.61, 0.355, 1)",
        }
      );

      animation.onfinish = () => confetti.remove();
    }
  }

  highlightCorrectShapes() {
    if (!this.selectedCell) return;

    const targetRowCell = this.grid[0][this.selectedCell.col];
    const targetColCell = this.grid[this.selectedCell.row][0];

    const rowElement = document.querySelector(
      `.cell[data-row="${targetRowCell.row}"][data-col="${targetRowCell.col}"]`
    );
    const colElement = document.querySelector(
      `.cell[data-row="${targetColCell.row}"][data-col="${targetColCell.col}"]`
    );

    if (rowElement) {
      rowElement.style.animation = "targetPulse 0.8s 2";
      rowElement.style.boxShadow = "0 0 0 4px gold";

      setTimeout(() => {
        rowElement.style.boxShadow = "";
      }, 1600);
    }

    if (colElement) {
      colElement.style.animation = "targetPulse 0.8s 2";
      colElement.style.boxShadow = "0 0 0 4px gold";

      setTimeout(() => {
        colElement.style.boxShadow = "";
      }, 1600);
    }
  }

  // updateTargetShapes() removed as elements are gone from HTML

  showHint() {
    // Functionality removed as per 30/60 layout redesign
    return;
  }

  autoDrawDemo() {
    if (!this.selectedCell) {
      this.showFeedback("First select a number for auto-demo!");
      return;
    }

    // Clear existing arrows
    this.resetArrows();

    const targetRowCell = this.grid[0][this.selectedCell.col];
    const targetColCell = this.grid[this.selectedCell.row][0];

    // Get cell positions
    const startPos =
      this.cellPositions[`${this.selectedCell.row},${this.selectedCell.col}`];
    const rowTargetPos =
      this.cellPositions[`${targetRowCell.row},${targetRowCell.col}`];
    const colTargetPos =
      this.cellPositions[`${targetColCell.row},${targetColCell.col}`];

    if (!startPos || !rowTargetPos || !colTargetPos) {
      this.showFeedback("Cannot perform auto-demo. Please try again.");
      return;
    }

    // Create first arrow (to row shape)
    const arrow1 = {
      startX: startPos.centerX,
      startY: startPos.centerY,
      endX: rowTargetPos.centerX,
      endY: rowTargetPos.centerY,
      points: this.createCurvedPoints(
        startPos.centerX,
        startPos.centerY,
        rowTargetPos.centerX,
        rowTargetPos.centerY
      ),
      color: this.getRandomArrowColor(),
      startRow: this.selectedCell.row,
      startCol: this.selectedCell.col,
      targetRow: targetRowCell.row,
      targetCol: targetRowCell.col,
    };

    // Create second arrow (to column shape)
    const arrow2 = {
      startX: startPos.centerX,
      startY: startPos.centerY,
      endX: colTargetPos.centerX,
      endY: colTargetPos.centerY,
      points: this.createCurvedPoints(
        startPos.centerX,
        startPos.centerY,
        colTargetPos.centerX,
        colTargetPos.centerY
      ),
      color: this.getRandomArrowColor(),
      startRow: this.selectedCell.row,
      startCol: this.selectedCell.col,
      targetRow: targetColCell.row,
      targetCol: targetColCell.col,
    };

    // Animate drawing
    this.animateArrowDrawing(arrow1, () => {
      this.arrows.push(arrow1);
      this.drawAllArrows();

      setTimeout(() => {
        this.animateArrowDrawing(arrow2, () => {
          this.arrows.push(arrow2);
          this.drawAllArrows();

          // Check arrows after both are drawn
          setTimeout(() => {
            this.checkArrows();
          }, 500);
        });
      }, 500);
    });
  }

  createCurvedPoints(startX, startY, endX, endY) {
    const points = [{ x: startX, y: startY }];

    // Create a curved path
    const midX = (startX + endX) / 2;
    const midY = (startY + endY) / 2;

    // Add a control point for curve
    const dx = endX - startX;
    const dy = endY - startY;
    const distance = Math.sqrt(dx * dx + dy * dy);

    // Create a gentle curve
    const controlX = midX + dy * 0.2;
    const controlY = midY - dx * 0.2;

    // Generate points along the curve
    for (let t = 0; t <= 1; t += 0.1) {
      const x =
        Math.pow(1 - t, 2) * startX +
        2 * (1 - t) * t * controlX +
        Math.pow(t, 2) * endX;
      const y =
        Math.pow(1 - t, 2) * startY +
        2 * (1 - t) * t * controlY +
        Math.pow(t, 2) * endY;
      points.push({ x, y });
    }

    points.push({ x: endX, y: endY });
    return points;
  }

  animateArrowDrawing(arrow, callback) {
    let progress = 0;
    const totalPoints = arrow.points.length;

    const animate = () => {
      if (progress >= totalPoints) {
        if (callback) callback();
        return;
      }

      // Draw partial arrow
      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
      this.drawAllArrows(); // Draw existing arrows

      // Draw the currently animating arrow
      if (progress > 1) {
        this.ctx.beginPath();
        this.ctx.moveTo(arrow.points[0].x, arrow.points[0].y);

        for (let i = 1; i < progress; i++) {
          this.ctx.lineTo(arrow.points[i].x, arrow.points[i].y);
        }

        this.ctx.strokeStyle = arrow.color;
        this.ctx.lineWidth = 4;
        this.ctx.stroke();

        // Draw arrowhead if we're at the end
        if (progress === totalPoints) {
          this.drawArrowhead(
            arrow.points[arrow.points.length - 2],
            arrow.points[arrow.points.length - 1],
            arrow.color
          );
        }
      }

      progress++;
      setTimeout(animate, 50);
    };

    animate();
  }

  resetArrows() {
    this.arrows = [];
    this.currentArrow = null;
    this.isDrawing = false;
    this.drawAllArrows();
  }

  showFeedback(message, isSuccess = false) {
    const feedbackElement = document.getElementById("feedback-message");
    if (!feedbackElement) {
      console.log("Feedback:", message);
      return;
    }

    // Clear previous content
    feedbackElement.innerHTML = "";

    // Create icon element
    const icon = document.createElement("i");
    icon.className = `fas ${isSuccess ? "fa-check-circle" : "fa-bullhorn"}`;

    // Create text node for message (safe from XSS)
    const textNode = document.createTextNode(` ${message}`);

    // Append both
    feedbackElement.appendChild(icon);
    feedbackElement.appendChild(textNode);

    feedbackElement.style.color = isSuccess ? "#2E7D32" : "#333";
    feedbackElement.style.borderLeftColor = isSuccess ? "#4CAF50" : "#6a89cc";
  }
}

// Initialize the game when page loads
window.addEventListener("DOMContentLoaded", () => {
  new GridGame();
});
