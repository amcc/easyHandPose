// Run startHandPose() in setup() to load the model and start detection.

const initialValues = { x: -10000, y: -10000 };
const initialValues3D = { x: 0, y: 0, z: 0 };

// All 21 ml5.js HandPose keypoints in landmark index order (0-20)
const handPartNames = [
  "wrist",
  "thumb_cmc", "thumb_mcp", "thumb_ip", "thumb_tip",
  "index_finger_mcp", "index_finger_pip", "index_finger_dip", "index_finger_tip",
  "middle_finger_mcp", "middle_finger_pip", "middle_finger_dip", "middle_finger_tip",
  "ring_finger_mcp", "ring_finger_pip", "ring_finger_dip", "ring_finger_tip",
  "pinky_finger_mcp", "pinky_finger_pip", "pinky_finger_dip", "pinky_finger_tip",
];

// Curated subset exposed as simple camelCase X/Y globals (fingertips + wrist)
const simpleHandParts = {
  wrist: "wrist",
  thumbTip: "thumb_tip",
  indexTip: "index_finger_tip",
  middleTip: "middle_finger_tip",
  ringTip: "ring_finger_tip",
  pinkyTip: "pinky_finger_tip",
};

// Standard 21-point hand skeleton connections (index pairs)
const defaultHandConnections = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [0, 17], [17, 18], [18, 19], [19, 20],
];

const capitalize = (str) => str.charAt(0).toUpperCase() + str.slice(1);
const createEmptyBox = () => ({ xMin: 0, xMax: 0, yMin: 0, yMax: 0, width: 0, height: 0 });
const createInitialKeypoints = () => handPartNames.map((name) => ({ ...initialValues, name }));
const createInitialKeypoints3D = () => handPartNames.map((name) => ({ ...initialValues3D, name }));

function createEmptyHand(handedness = "") {
  return {
    confidence: 0,
    handedness,
    detected: false,
    box: createEmptyBox(),
    keypoints: createInitialKeypoints(),
    keypoints3D: createInitialKeypoints3D(),
    ...Object.fromEntries(handPartNames.map((part) => [part, { ...initialValues }])),
  };
}

// Public globals for p5.js sketches (all pre-initialized so draw() never crashes)
let handPose;
let hands = [];
let handDetected = false;
let leftHandDetected = false;
let rightHandDetected = false;
let hand = createEmptyHand();
let leftHand = createEmptyHand("Left");
let rightHand = createEmptyHand("Right");
let keypoints = hand.keypoints;
let keypoints3D = hand.keypoints3D;
let handConnections = defaultHandConnections.map((pair) => [...pair]);

// Internal state
let _handImageInput = false;
let _handInput;
let _handPoseVideo;
let _handFlipped = false;
let _handCallback = null;

// Sync simple global variables (indexTipX, leftIndexTipX, rightIndexTipX, etc.) onto window/globalThis
function syncSimpleHandVariables() {
  for (const simpleName in simpleHandParts) {
    const ml5Name = simpleHandParts[simpleName];
    const capName = capitalize(simpleName);

    globalThis[simpleName + "X"] = hand[ml5Name].x;
    globalThis[simpleName + "Y"] = hand[ml5Name].y;

    globalThis["left" + capName + "X"] = leftHand[ml5Name].x;
    globalThis["left" + capName + "Y"] = leftHand[ml5Name].y;

    globalThis["right" + capName + "X"] = rightHand[ml5Name].x;
    globalThis["right" + capName + "Y"] = rightHand[ml5Name].y;
  }
}

// Pre-fill all simple X/Y globals immediately on script load
syncSimpleHandVariables();

async function startHandPose(videoOrImage, options = {}, callback = null) {
  if (typeof videoOrImage === "function") {
    callback = videoOrImage;
    videoOrImage = null;
    options = {};
  } else if (typeof options === "function") {
    callback = options;
    options = {};
  }

  const isPlainOptions =
    videoOrImage && typeof videoOrImage === "object" && !videoOrImage.elt && !videoOrImage.canvas &&
    !(typeof HTMLElement !== "undefined" && videoOrImage instanceof HTMLElement);

  if (isPlainOptions) {
    options = videoOrImage;
    videoOrImage = null;
  }

  _handCallback = callback || options.onResults || null;

  const requestedFlip = options.flipped ?? options.flipHorizontal ?? Boolean(videoOrImage?.flipped);

  // Strip flipped and wrapper-only flags before passing to ml5 so coordinates are never double-flipped
  const {
    flipped: _f,
    flipHorizontal: _fh,
    onReady,
    onResults: _or,
    ...ml5Options
  } = options;

  handPose = await ml5.handPose(ml5Options, () => {
    console.log("🖐️ HandPose model loaded!");
  });

  if (typeof handPose?.getConnections === "function") {
    const connections = handPose.getConnections();
    if (Array.isArray(connections) && connections.length > 0) {
      handConnections = connections;
    }
  }

  onReady?.(handPose);

  _handInput = videoOrImage;
  if (!_handInput) {
    const w = typeof width === "number" && width > 0 ? width : 640;
    const h = typeof height === "number" && height > 0 ? height : 480;
    _handPoseVideo = createCapture(VIDEO, { flipped: requestedFlip });
    _handPoseVideo.size(w, h);
    _handPoseVideo.hide();
    _handInput = _handPoseVideo;
    _handImageInput = false;
  } else {
    _handImageInput = !_handInput.elt || _handInput.elt.nodeName !== "VIDEO";
  }

  // ml5@1.4+ already flips coordinates when p5's video.flipped is true,
  // so only flip manually when flipped was requested on an unflipped input
  _handFlipped = requestedFlip && !_handInput?.flipped;

  // Start detecting hands in either a static image or live video
  if (_handImageInput) {
    handPose.detect(_handInput, gotHands);
  } else {
    handPose.detectStart(_handInput, gotHands);
  }

  logHandPoseMessage();
  return handPose;
}

function gotHands(results) {
  const safeResults = Array.isArray(results) ? results : [];
  hands = safeResults.map((raw) => normalizeHand(_handFlipped ? flipHandHorizontally(raw) : raw));

  if (hands.length > 0) {
    populateHand(hand, hands[0]);
    handDetected = true;
  } else {
    resetHandObject(hand, "");
    handDetected = false;
  }

  const detectedLeft = hands.find((h) => h.handedness?.toLowerCase() === "left");
  if (detectedLeft) {
    populateHand(leftHand, detectedLeft);
    leftHandDetected = true;
  } else {
    resetHandObject(leftHand, "Left");
    leftHandDetected = false;
  }

  const detectedRight = hands.find((h) => h.handedness?.toLowerCase() === "right");
  if (detectedRight) {
    populateHand(rightHand, detectedRight);
    rightHandDetected = true;
  } else {
    resetHandObject(rightHand, "Right");
    rightHandDetected = false;
  }

  keypoints = hand.keypoints;
  keypoints3D = hand.keypoints3D;
  syncSimpleHandVariables();
  _handCallback?.(hands);
}

function flipHandPointHorizontally(point) {
  const w = typeof width === "number" && width > 0 ? width : 640;
  return { ...point, x: w - point.x };
}

function flipHandPoint3DHorizontally(point) {
  return { ...point, x: -point.x };
}

function flipHandedness(handedness) {
  if (handedness === "Left") return "Right";
  if (handedness === "Right") return "Left";
  return handedness;
}

function flipHandHorizontally(rawHand) {
  const flippedHand = { ...rawHand };

  if (rawHand.handedness) {
    flippedHand.handedness = flipHandedness(rawHand.handedness);
  }

  if (Array.isArray(rawHand.keypoints)) {
    flippedHand.keypoints = rawHand.keypoints.map(flipHandPointHorizontally);
  }

  if (Array.isArray(rawHand.keypoints3D)) {
    flippedHand.keypoints3D = rawHand.keypoints3D.map(flipHandPoint3DHorizontally);
  }

  for (const part of handPartNames) {
    if (typeof rawHand[part]?.x === "number") {
      flippedHand[part] = flipHandPointHorizontally(rawHand[part]);
    }
  }

  if (rawHand.box) {
    const w = typeof width === "number" && width > 0 ? width : 640;
    flippedHand.box = {
      ...rawHand.box,
      xMin: w - rawHand.box.xMax,
      xMax: w - rawHand.box.xMin,
    };
  }

  return flippedHand;
}

function computeHandBox(points) {
  if (!Array.isArray(points) || points.length === 0) return createEmptyBox();
  let xMin = Infinity;
  let xMax = -Infinity;
  let yMin = Infinity;
  let yMax = -Infinity;
  for (const p of points) {
    if (typeof p?.x !== "number" || typeof p?.y !== "number") continue;
    if (p.x < xMin) xMin = p.x;
    if (p.x > xMax) xMax = p.x;
    if (p.y < yMin) yMin = p.y;
    if (p.y > yMax) yMax = p.y;
  }
  if (!Number.isFinite(xMin)) return createEmptyBox();
  return { xMin, xMax, yMin, yMax, width: xMax - xMin, height: yMax - yMin };
}

function normalizeHand(rawHand) {
  const normalized = { ...rawHand, detected: true };

  const safeKeypoints = handPartNames.map((name, index) => {
    const kp = rawHand.keypoints?.[index] || rawHand[name];
    return typeof kp?.x === "number" && typeof kp?.y === "number"
      ? { ...kp, name: kp.name || name }
      : { ...initialValues, name };
  });

  const safeKeypoints3D = handPartNames.map((name, index) => {
    const kp = rawHand.keypoints3D?.[index];
    return typeof kp?.x === "number" && typeof kp?.y === "number"
      ? { ...kp, z: kp.z ?? 0, name: kp.name || name }
      : { ...initialValues3D, name };
  });

  normalized.confidence = typeof rawHand.confidence === "number" ? rawHand.confidence : 0;
  normalized.handedness = rawHand.handedness || "";
  normalized.keypoints = safeKeypoints;
  normalized.keypoints3D = safeKeypoints3D;
  normalized.box = rawHand.box || computeHandBox(safeKeypoints);

  for (let i = 0; i < handPartNames.length; i++) {
    const part = handPartNames[i];
    const direct = rawHand[part];
    normalized[part] =
      typeof direct?.x === "number" && typeof direct?.y === "number"
        ? { ...direct }
        : { ...safeKeypoints[i] };
  }

  return normalized;
}

function populateHand(target, source) {
  target.confidence = source.confidence;
  target.handedness = source.handedness;
  target.detected = true;
  target.box = source.box;
  target.keypoints = source.keypoints;
  target.keypoints3D = source.keypoints3D;
  for (const part of handPartNames) {
    target[part] = source[part];
  }
}

function resetHandObject(target, handedness) {
  target.confidence = 0;
  target.handedness = handedness;
  target.detected = false;
  target.box = createEmptyBox();
  target.keypoints = createInitialKeypoints();
  target.keypoints3D = createInitialKeypoints3D();
  for (const part of handPartNames) {
    target[part] = { ...initialValues };
  }
}

function logHandPoseMessage() {
  console.log(`
🖐️🖐️🖐️🖐️🖐️🖐️🖐️🖐️🖐️🖐️🖐️🖐️🖐️🖐️🖐️🖐️🖐️🖐️🖐️🖐️🖐️🖐️
EasyHandPose allows you to use ML5JS HandPose
easily without extra code.

Try indexTipX, leftIndexTipX, rightIndexTipX,
hand, leftHand, rightHand, or hands!
🖐️🖐️🖐️🖐️🖐️🖐️🖐️🖐️🖐️🖐️🖐️🖐️🖐️🖐️🖐️🖐️🖐️🖐️🖐️🖐️🖐️🖐️
`);
}
