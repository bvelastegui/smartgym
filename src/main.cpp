#include <Arduino.h>
#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>
#include <ESP32Servo.h>

// Definición de pines para Torniquetes Virtuales
#define TRIG_IN 13
#define ECHO_IN 12
#define TRIG_OUT 14
#define ECHO_OUT 27

// Otros pines
#define POT_PIN 34
#define SERVO_PIN 15
#define LED_PIN 2

#define SCREEN_WIDTH 128
#define SCREEN_HEIGHT 64
Adafruit_SSD1306 display(SCREEN_WIDTH, SCREEN_HEIGHT, &Wire, -1);

Servo windowServo;

// Variables de estado
int aforoTotal = 0;
bool personInDoorwayIn = false;
bool personInDoorwayOut = false;
unsigned long lastSerialTime = 0;

// Umbral de detección en centímetros (Simulando un torniquete)
const int UMBRAL_DISTANCIA = 50; 

// Función para medir distancia en cm
int measureDistance(int trigPin, int echoPin) {
  digitalWrite(trigPin, LOW);
  delayMicroseconds(2);
  digitalWrite(trigPin, HIGH);
  delayMicroseconds(10);
  digitalWrite(trigPin, LOW);
  
  long duration = pulseIn(echoPin, HIGH, 30000); // Timeout de 30ms
  if (duration == 0) return 400; // Fuera de rango
  return duration * 0.034 / 2;
}

void setup() {
  Serial.begin(115200);
  
  pinMode(TRIG_IN, OUTPUT);
  pinMode(ECHO_IN, INPUT);
  pinMode(TRIG_OUT, OUTPUT);
  pinMode(ECHO_OUT, INPUT);
  pinMode(POT_PIN, INPUT);
  pinMode(LED_PIN, OUTPUT);
  
  windowServo.attach(SERVO_PIN);
  windowServo.write(0);

  if(!display.begin(SSD1306_SWITCHCAPVCC, 0x3C)) {
    Serial.println(F("Error OLED"));
    for(;;);
  }
}

void loop() {
  // 1. LECTURA DE SENSORES ULTRASÓNICOS
  int distIn = measureDistance(TRIG_IN, ECHO_IN);
  int distOut = measureDistance(TRIG_OUT, ECHO_OUT);
  int potValue = analogRead(POT_PIN);
  
  // Lógica de Ingreso (Torniquete Entrada)
  if (distIn < UMBRAL_DISTANCIA && !personInDoorwayIn) {
    aforoTotal++;
    personInDoorwayIn = true; // Bloquea conteo múltiple hasta que la persona pase
  } else if (distIn > (UMBRAL_DISTANCIA + 10)) {
    personInDoorwayIn = false; // La puerta está libre de nuevo
  }

  // Lógica de Salida (Torniquete Salida)
  if (distOut < UMBRAL_DISTANCIA && !personInDoorwayOut) {
    if (aforoTotal > 0) aforoTotal--; // Evitar aforo negativo
    personInDoorwayOut = true;
  } else if (distOut > (UMBRAL_DISTANCIA + 10)) {
    personInDoorwayOut = false;
  }

  // 2. ACCIÓN EDGE (Calidad de Aire)
  int co2Ppm = map(potValue, 0, 4095, 400, 2000);
  
  if (co2Ppm > 1000) {
    digitalWrite(LED_PIN, HIGH); 
    windowServo.write(90);       
  } else {
    digitalWrite(LED_PIN, LOW);  
    windowServo.write(0);        
  }

  // 3. ACTUALIZACIÓN VISUAL (OLED)
  display.clearDisplay();
  display.setTextSize(1);
  display.setTextColor(WHITE);
  display.setCursor(0, 0);
  display.println("Smart Building V2");
  display.drawLine(0, 10, 128, 10, WHITE);
  
  display.setCursor(0, 25);
  display.print("Aforo: ");
  display.println(aforoTotal);
  
  display.setCursor(0, 45);
  display.print("CO2:   ");
  display.print(co2Ppm);
  display.println(" ppm");
  display.display();

  // 4. TRANSMISIÓN CSV HACIA FOG (PYTHON)
  if (millis() - lastSerialTime > 1000) {
    Serial.print(aforoTotal);
    Serial.print(",");
    Serial.println(co2Ppm);
    lastSerialTime = millis();
  }
}