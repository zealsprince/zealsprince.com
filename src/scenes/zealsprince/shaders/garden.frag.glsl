float rim = 1.0 - abs(dot(normalize(normal), normalize(vViewPosition)));
gl_FragColor.a = mix(uFace, 1.0, pow(rim, 2.5)) * opacity;
