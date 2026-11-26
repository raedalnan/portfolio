varying float vSpark;

void main()
{
    float distanceToCenter = distance(gl_PointCoord, vec2(.5));
    float haze = 1.0 - smoothstep(.025, .47, distanceToCenter);
    float core = 1.0 - smoothstep(.02, .13, distanceToCenter);
    vec3 color = mix(vec3(1.0, .17, .035), vec3(1.0, .74, .43), core);
    gl_FragColor = vec4(color, (haze * .30 + core * .72) * vSpark);
    #include <colorspace_fragment>
}
