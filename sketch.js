// See README.md for all the hand variables, objects, and options you can use.

// make a variable for the webcam video
let video;

function setup() {
  createCanvas(640, 480);

  // turn on and use the webcam
  video = createCapture(VIDEO, { flipped: true });
  video.size(width, height);
  video.hide();

  // start handPose and give it the webcam video as input
  startHandPose(video, { flipped: true });
}

function draw() {
  background(220);

  // optionally display the video
  image(video, 0, 0);

  noStroke();

  // draw circles on the index finger tip of each hand
  // (or use indexTipX, indexTipY for whichever hand is detected first)
  fill(0, 255, 255);
  circle(leftIndexTipX, leftIndexTipY, 30);

  fill(255, 0, 255);
  circle(rightIndexTipX, rightIndexTipY, 30);
}
