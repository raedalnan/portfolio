uniform float uTime;
uniform float uPixelRatio;
uniform float uSize;
uniform float uHeight;
uniform vec2 uMouse;
uniform float uMouseStrength;

attribute float aScale;
varying float vSpark;

void main()
{
    vec4 modelPosition = modelMatrix * vec4(position, 1.0);
    float phase = position.x * 6.1 + position.z * 7.0;
    modelPosition.xyz += vec3(
        sin(uTime * (.43+.32*aScale) + phase)*.52 + sin(uTime*.31-phase)*.34,
        sin(uTime * (.57+.38*aScale) + phase * 1.4)*.48 + cos(uTime*.37+phase)*.23,
        cos(uTime * (.49+.31*aScale) - phase)*.47
    );

    vec4 viewPosition = viewMatrix * modelPosition;
    float depth = 3.2 + aScale * 1.4;
    vec2 target = uMouse * depth / vec2(projectionMatrix[0][0], projectionMatrix[1][1]);
    // A seeded polar distribution gives the pointer a concentrated, stable core.
    float seed = fract(sin(phase * 17.13) * 4317.27);
    float radius = pow(seed, 1.65);
    float angle = phase * 8.1 + uTime * (.35 + .42 * aScale);
    float wander = sin(uTime * .77 + phase) + .55 * sin(uTime * 1.63 - phase);
    angle += radius * wander;
    float extent = (1.0 + 34.0 * radius) * (1.0 + .23 * radius * sin(phase + uTime * 1.23));
    float unitsPerPixel = 2.0 * depth / (uHeight * projectionMatrix[1][1]);
    target += vec2(cos(angle), sin(angle)) * extent * unitsPerPixel;
    viewPosition.xyz = mix(viewPosition.xyz, vec3(target, -depth), uMouseStrength);
    gl_Position = projectionMatrix * viewPosition;
    gl_PointSize = clamp(uSize * aScale * uPixelRatio / max(1.0, -viewPosition.z), 1.0, mix(30.0, 6.0 * uPixelRatio, uMouseStrength));
    vSpark = .58 + .42 * sin(uTime * 1.8 + phase * 2.8);
}
