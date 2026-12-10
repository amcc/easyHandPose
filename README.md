# 🚀 ML5JS easyHandPose

[try the demo](https://lab.amcc.io/easyHandPose)

[try in the p5.js editor](https://editor.p5js.org/amcc/sketches/xLZtS0QQM)

easyHandPose allows you to easily use [ML5JS handPose](https://docs.ml5js.org/#/reference/handpose) without worrying about the more advanced coding techniques and complexity. You can just have fun - then learn that stuff later. It can be used in 2 ways:

1. For the beginner you can use this just like detecting the mouse. In p5js you can use the mouse to control things by using the p5js system variables: `mouseX` and `mouseY`. With easyHandPose you use the same camelCase style for any fingertip or wrist, either for whichever hand is visible (`indexTipX`, `indexTipY`) or for a specific hand (`leftIndexTipX`, `rightIndexTipY`). See the full list of options below.
2. You can access **all 21 hand landmarks** using object notation in the exact snake_case style of ML5JS. This is a bit more advanced - and matches the official ML5JS library when you are ready to step into it. For example, use `hand.index_finger_tip.x`, `leftHand.thumb_tip.y`, or `rightHand.middle_finger_pip.x`.

This code does a few things to stop errors if no hands are detected: all simple variables, the `hand`, `leftHand` and `rightHand` objects, and all 21 keypoints are pre-filled with off-screen initial values (`-10000`). If you want to see how this is done open the `easyHandPose.js` file.

How to use this sketch:

1. The simple way:

```js
circle(indexTipX, indexTipY, 30);
circle(leftThumbTipX, leftThumbTipY, 30);
circle(rightPinkyTipX, rightPinkyTipY, 30);
```

2. The standard more feature rich way:

```js
circle(hand.index_finger_tip.x, hand.index_finger_tip.y, 30);
circle(leftHand.thumb_tip.x, leftHand.thumb_tip.y, 30);
circle(rightHand.pinky_finger_mcp.x, rightHand.pinky_finger_mcp.y, 30);
```

## Documentation

### Starting HandPose

Call `startHandPose()` in `setup()`:

```js
video = createCapture(VIDEO, { flipped: true });
video.size(width, height);
video.hide();

startHandPose(video, { flipped: true });
```

You can also call `startHandPose()` with no video (it will turn on the webcam for you), pass in a `p5.Image`, or pass ML5JS handPose options such as `{ flipped: true, maxHands: 4 }`:

```js
startHandPose(video, {
  flipped: true, // mirror X coordinates to match a flipped webcam
  maxHands: 2, // maximum number of hands to detect (default in ml5 is 2)
  onReady: () => console.log("Ready!"), // optional callback when loaded
  onResults: (hands) => {}, // optional callback on each frame (or pass as 3rd argument)
});
```

### Full list of simple `X` and `Y` variables you can use

To keep things beginner-friendly, the 6 most common points (the wrist and all 5 fingertips) are available as simple camelCase variables.

**Either hand (first detected hand):**

```
wristX
wristY
thumbTipX
thumbTipY
indexTipX
indexTipY
middleTipX
middleTipY
ringTipX
ringTipY
pinkyTipX
pinkyTipY
```

**Left hand:**

```
leftWristX
leftWristY
leftThumbTipX
leftThumbTipY
leftIndexTipX
leftIndexTipY
leftMiddleTipX
leftMiddleTipY
leftRingTipX
leftRingTipY
leftPinkyTipX
leftPinkyTipY
```

**Right hand:**

```
rightWristX
rightWristY
rightThumbTipX
rightThumbTipY
rightIndexTipX
rightIndexTipY
rightMiddleTipX
rightMiddleTipY
rightRingTipX
rightRingTipY
rightPinkyTipX
rightPinkyTipY
```

### Using `hand`, `leftHand` and `rightHand` objects (all 21 landmarks)

When you want knuckles, middle joints, confidence, or 3D positions, use the `hand` (first detected hand), `leftHand`, or `rightHand` objects. These follow ML5JS's exact `snake_case` naming so everything transfers directly to the official ML5JS documentation.

Each part has `x` and `y` pixel values (for example `leftHand.index_finger_tip.x` and `leftHand.index_finger_tip.y`):

```
wrist
thumb_cmc
thumb_mcp
thumb_ip
thumb_tip
index_finger_mcp
index_finger_pip
index_finger_dip
index_finger_tip
middle_finger_mcp
middle_finger_pip
middle_finger_dip
middle_finger_tip
ring_finger_mcp
ring_finger_pip
ring_finger_dip
ring_finger_tip
pinky_finger_mcp
pinky_finger_pip
pinky_finger_dip
pinky_finger_tip
```

#### What do `mcp`, `pip`, `dip` and `tip` mean?

The joint names come from hand anatomy, working outward from the palm to the end of each finger:

- **`mcp`** (*metacarpophalangeal*) — the base knuckle where the finger joins your palm.
- **`pip`** (*proximal interphalangeal*) — the middle knuckle of the finger (the larger bending joint in the middle).
- **`dip`** (*distal interphalangeal*) — the top joint of the finger, just below the fingertip.
- **`tip`** — the very end of the finger (fingertip).

The thumb has one fewer joint, so it uses **`cmc`** (the base joint near the wrist), **`mcp`** (the thumb knuckle), **`ip`** (the single bending joint near the end), and **`tip`** (the thumb tip).

In addition, each hand object (`hand`, `leftHand`, `rightHand`) has:

- `confidence` — a score between `0` and `1` of how confident the model is that a hand is detected.
- `detected` — `true` if that hand can be seen on the camera, `false` if not (also available as `handDetected`, `leftHandDetected` and `rightHandDetected`).
- `handedness` — `"Left"` or `"Right"`.
- `box` — an object with `xMin`, `xMax`, `yMin`, `yMax`, `width` and `height`.
- `keypoints` — an array of all 21 2D keypoints (`{ x, y, name }`).
- `keypoints3D` — an array of all 21 3D keypoints (`{ x, y, z, name }`).

Example of checking if a hand is visible before drawing:

```js
if (leftHand.detected) {
  circle(leftHand.index_finger_tip.x, leftHand.index_finger_tip.y, 40);
}
```

Or using confidence directly like `easyBodyPose`:

```js
if (hand.confidence > 0) {
  circle(hand.wrist.x, hand.wrist.y, 50);
}
```

### Other objects

```
keypoints
keypoints3D
handConnections
```

- `keypoints` and `keypoints3D` are pre-filled 21-item arrays for the primary `hand` (useful for looping over every joint without an `if` statement).
- `handConnections` is an array of `[startIndex, endIndex]` pairs for drawing the hand skeleton.

### Drawing a hand skeleton

```js
stroke(0, 255, 180);
strokeWeight(3);
for (let i = 0; i < handConnections.length; i++) {
  let connection = handConnections[i];
  let ptA = keypoints[connection[0]];
  let ptB = keypoints[connection[1]];
  line(ptA.x, ptA.y, ptB.x, ptB.y);
}
```

### Measuring a pinch gesture

```js
let pinch = dist(thumbTipX, thumbTipY, indexTipX, indexTipY);
if (handDetected && pinch < 30) {
  fill(255, 255, 0);
  circle(indexTipX, indexTipY, 60);
}
```

## Can I use this like the original handPose `hands` array?

Yes! To access all detected hands as you would normally in ML5JS HandPose, use the `hands` array (and `handPose` for the model instance itself). [See the original handPose documentation in order to understand this](https://docs.ml5js.org/#/reference/handpose).

```js
for (let i = 0; i < hands.length; i++) {
  let detectedHand = hands[i];
  for (let j = 0; j < detectedHand.keypoints.length; j++) {
    let kp = detectedHand.keypoints[j];
    circle(kp.x, kp.y, 8);
  }
}
```

## 🚀 Why did you make this and how does it work?

EasyHandPose was made because playing with hand tracking is fun, and it is a lovely way to connect movement to creative code. Using HandPose normally requires understanding async loading, arrays, nested objects, handedness checks, and conditionals just to draw a single dot on a finger without crashing.

_🥐 Why camelCase for simple globals (`leftIndexTipX`) and snake_case for objects (`leftHand.index_finger_tip.x`)?_

The simple globals match p5.js's built-in style (`mouseX`, `mouseY`) and focus on the 6 points you use most (wrist and fingertips) so beginners aren't overwhelmed by 84 variables with anatomical joint names. Once you're ready for all 21 joints, object notation steps cleanly into ML5JS's native naming (`index_finger_tip`, `thumb_mcp`, etc.) so your code matches the official ML5JS docs.

_🍖 Why have `hand`, `leftHand`, `rightHand` AND `hands`?_

Sometimes you just want to hold up *any* hand and test an idea (`hand` / `indexTipX`). Other times you want two-handed interactions (`leftHand` and `rightHand` / `leftIndexTipX` and `rightIndexTipX`). And when you want to track more than two hands or loop over every detection, `hands` gives you the full ML5JS array.

_🍦 Why is the canvas in the centre of the screen?_

We wanted to add a tiny bit of styling - it looks horrible when the canvas is stuck in the top corner, so a tiny bit of CSS has been added - check out the `style.css` file where there's a comment about this.
