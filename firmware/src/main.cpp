// Two-servo desk walker: starter firmware.
// Drive it over the USB cable from a serial monitor at 115200 baud (keys below).
//
//   w  walk forward      s  back up         space or x  stop
//   a  turn left         d  turn right      (on the spot)
//   q  curve left        e  curve right     (while walking)
//   z  back, turning left     c  back, turning right
//   + / -  step faster / slower
//   f F  trim the front servo by 1 degree   r R  trim the rear servo
//   t  test: swings the FRONT legs, then the REAR legs      ?  status
//
// A new command is needed every WALK_TIMEOUT_MS or it stops, so it can't wander off for long.

#include <Arduino.h>
#include <math.h>
#if defined(ESP8266)
#include <Servo.h>
#endif

// ---------- settings to check ----------
#ifndef PIN_FRONT
#define PIN_FRONT 13
#define PIN_REAR 10
#endif
const float US_PER_DEG = 10.0f;   // typical SG90: about 500-2400 us over 180 degrees
const float US_CENTER = 1500.0f;
const int SERVO_SIGN = +1;        // set to -1 if left and right are swapped
float trimFront = 0, trimRear = 0; // degrees; note the values shown by '?' and put them here
const float LIMIT = 42.0f;        // the legs were checked clear of everything to 45 degrees
const uint32_t WALK_TIMEOUT_MS = 8000;
float stepHz = 1.2f;              // as simulated; turning on the spot needs about this pace
// ---------------------------------------

// angle = center + amp*sin(phase + ph) + amp2*sin(2*phase + ph2)     (degrees)
struct Gait { const char *name; float cF, aF, hF, pF, cR, aR, phR, hR, pR; };
//                              front: center amp amp2 ph2 | rear: center amp phase amp2 ph2
const Gait STAND   = {"stand",        0,  0,  0,   0,    0,  0,    0,  0,   0};
const Gait FORWARD = {"forward",      0, 28,  0,   0,    0, 28,  140,  0,   0};
const Gait BACK    = {"back",         0, 28,  0,   0,    0, 28, -140,  0,   0};
const Gait SPIN_L  = {"turn left",   15,  5, 16, -91,   10, 13, -103, 16,  51};
const Gait SPIN_R  = {"turn right", -15,  5, 16,  89,  -10, 13, -103, 16, 231};
const Gait CURVE_L = {"curve left",  15, 24,  0,   0,  -14, 27,  146,  0,   0};
const Gait CURVE_R = {"curve right",-15, 24,  0,   0,   14, 27,  146,  0,   0};
const Gait BACK_L  = {"back, turning left",  -14, 27, 0, 0,  15, 24, -146, 0, 0};
const Gait BACK_R  = {"back, turning right",  14, 27, 0, 0, -15, 24, -146, 0, 0};

Gait now = STAND, goal = STAND;
float phase = 0, outF = 0, outR = 0;
uint32_t lastCommand = 0, lastTick = 0, testStart = 0;

#if defined(ESP8266)
Servo servoFront, servoRear;
void attachServo(bool front) { (front ? servoFront : servoRear).attach(front ? PIN_FRONT : PIN_REAR, 500, 2500, 1500); }
void writeUs(bool front, float us) { (front ? servoFront : servoRear).writeMicroseconds((int)us); }
#else
// The ESP32's own PWM hardware: 50 Hz, 14 bits. No library needed.
const int BITS = 14;
void attachServo(bool front) {
  int pin = front ? PIN_FRONT : PIN_REAR;
#if ESP_ARDUINO_VERSION_MAJOR >= 3
  ledcAttach(pin, 50, BITS);
#else
  ledcSetup(front ? 0 : 2, 50, BITS);
  ledcAttachPin(pin, front ? 0 : 2);
#endif
}
void writeUs(bool front, float us) {
  uint32_t duty = (uint32_t)(us / 20000.0f * (1 << BITS) + 0.5f);
#if ESP_ARDUINO_VERSION_MAJOR >= 3
  ledcWrite(front ? PIN_FRONT : PIN_REAR, duty);
#else
  ledcWrite(front ? 0 : 2, duty);
#endif
}
#endif

void setAngle(bool front, float deg) {
  deg = constrain(deg + (front ? trimFront : trimRear), -LIMIT, LIMIT);
  writeUs(front, US_CENTER + SERVO_SIGN * deg * US_PER_DEG);
}

float ease(float from, float to, float k) { return from + (to - from) * k; }
float easeTurn(float from, float to, float k) { // the short way round for a phase
  float d = fmodf(to - from + 540.0f, 360.0f);
  if (d < 0) d += 360.0f;
  return from + (d - 180.0f) * k;
}

void go(const Gait &g) {
  goal = g;
  // From a standstill there is no old rhythm to blend from, so take the new timing at once.
  if (now.aF + now.aR + now.hF + now.hR < 1) { now.phR = g.phR; now.pF = g.pF; now.pR = g.pR; phase = 0; }
  lastCommand = millis();
  Serial.println(g.name);
}

void command(char k) {
  switch (k) {
    case 'w': go(FORWARD); break;
    case 's': go(BACK); break;
    case 'a': go(SPIN_L); break;
    case 'd': go(SPIN_R); break;
    case 'q': go(CURVE_L); break;
    case 'e': go(CURVE_R); break;
    case 'z': go(BACK_L); break;
    case 'c': go(BACK_R); break;
    case ' ': case 'x': go(STAND); break;
    case '+': case '=': stepHz = min(1.5f, stepHz + 0.1f); Serial.printf("%.1f steps/s\n", stepHz); break;
    case '-': stepHz = max(0.4f, stepHz - 0.1f); Serial.printf("%.1f steps/s\n", stepHz); break;
    case 'f': trimFront -= 1; Serial.printf("front trim %.0f\n", trimFront); break;
    case 'F': trimFront += 1; Serial.printf("front trim %.0f\n", trimFront); break;
    case 'r': trimRear -= 1; Serial.printf("rear trim %.0f\n", trimRear); break;
    case 'R': trimRear += 1; Serial.printf("rear trim %.0f\n", trimRear); break;
    case 't': go(STAND); testStart = millis(); Serial.println("test: front +20, then rear +20. Seen from above, each pair should turn counterclockwise"); break;
    case '?': Serial.printf("%s, %.1f steps/s, trim front %.0f rear %.0f\n", goal.name, stepHz, trimFront, trimRear); break;
  }
}

void setup() {
  Serial.begin(115200);
  // One servo at a time, so their starting jolts don't land on the USB supply together.
  setAngle(true, 0);
  attachServo(true); setAngle(true, 0);
  delay(700);
  attachServo(false); setAngle(false, 0);
  delay(700);
  Serial.println("Walker ready. Keys: w a s d, q e, z c, space, t, ?");
}

void loop() {
  while (Serial.available()) command((char)Serial.read());
  uint32_t t = millis();
  if (t - lastTick < 20) return;       // one update for each 50 Hz servo pulse
  float dt = min(0.05f, (t - lastTick) / 1000.0f);
  lastTick = t;

  if (goal.name != STAND.name && t - lastCommand > WALK_TIMEOUT_MS) { go(STAND); Serial.println("(timed out)"); }

  // Blend between gaits over about a third of a second.
  float k = min(1.0f, dt / 0.12f);
  now.cF = ease(now.cF, goal.cF, k); now.aF = ease(now.aF, goal.aF, k); now.hF = ease(now.hF, goal.hF, k);
  now.cR = ease(now.cR, goal.cR, k); now.aR = ease(now.aR, goal.aR, k); now.hR = ease(now.hR, goal.hR, k);
  if (goal.name != STAND.name) {       // stopping keeps the old timing while the swing dies away
    now.phR = easeTurn(now.phR, goal.phR, k); now.pF = easeTurn(now.pF, goal.pF, k); now.pR = easeTurn(now.pR, goal.pR, k);
  }

  phase = fmodf(phase + 360.0f * stepHz * dt, 360.0f);
  outF = now.cF + now.aF * sinf(radians(phase)) + now.hF * sinf(radians(2 * phase + now.pF));
  outR = now.cR + now.aR * sinf(radians(phase + now.phR)) + now.hR * sinf(radians(2 * phase + now.pR));
  if (testStart) {
    uint32_t e = t - testStart;
    outF = e < 1000 ? 20 : 0;
    outR = e >= 1500 && e < 2500 ? 20 : 0;
    if (e > 3000) testStart = 0;
  }
  setAngle(true, outF);
  setAngle(false, outR);
}
