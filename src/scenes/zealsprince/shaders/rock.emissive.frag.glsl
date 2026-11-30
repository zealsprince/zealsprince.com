// The lamp's colour bouncing up onto faces that look down
totalEmissiveRadiance += uBounceColour * uBounce * max(0.0, -normalize(vRockNormal).y) * diffuseColor.rgb;
