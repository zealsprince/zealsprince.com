float bladeT = uv.y;
        float bladeSide = position.x;
        float bladeHeight = aShape.y;
        float bladeDroop = aShape.w;
        vec3 bladeAcross = vec3(cos(aShape.x), 0.0, sin(aShape.x));

        vec2 bladeBase = aRoot.xz;
        // Wind, and on top of it whatever the island's turning throws at the blade
        vec2 bladeWind = windAt(bladeBase, aSway.x, uWindTime) + turnAt(bladeBase) * uTurn.x;
        float bladePush = length(bladeWind);
        bladeWind *= min(1.0, uTurn.y / max(bladePush, 1e-4));
        // A blade hanging over the edge only clears the rock by leaning
        // out, so nothing gets to push one back in
        vec2 bladeOut = normalize(bladeBase);
        bladeWind -= bladeOut * min(0.0, dot(bladeWind, bladeOut)) * step(1e-3, bladeDroop);
        vec2 bladeLean = aLean + bladeWind;

        float leanAmount = min(dot(bladeLean, bladeLean), 1.0);
        vec3 bladeControl = vec3(0.0, bladeHeight * 0.55, 0.0);
        vec3 bladeTip = vec3(bladeLean.x, 0.0, bladeLean.y) * bladeHeight
          + vec3(0.0, bladeHeight * (1.0 - 0.45 * leanAmount) - bladeDroop * bladeHeight, 0.0);

        float bladeRest = 1.0 - bladeT;
        vec3 bladeSpine = 2.0 * bladeRest * bladeT * bladeControl + bladeT * bladeT * bladeTip;
        vec3 bladeAlong = normalize(2.0 * bladeRest * bladeControl + 2.0 * bladeT * (bladeTip - bladeControl) + vec3(0.0, 1e-4, 0.0));
        // Grass tapers to a point; a seed stalk stays thin and swells into
        // a small head near its end
        float headAlong = clamp((bladeT - uHead.x) / (1.0 - uHead.x), 0.0, 1.0);
        float stalkHalf = bladeT > uHead.x ? max(aShape.z * 0.5, uHead.y * sin(headAlong * 3.14159)) : aShape.z * 0.5;
        float bladeHalf = mix(aShape.z * 0.5 * pow(bladeRest, 0.7), stalkHalf, aKind);

        vec3 bladePosition = aRoot + bladeSpine + bladeAcross * bladeSide * bladeHalf;
        vec3 bladeFace = normalize(cross(bladeAcross, bladeAlong));
        vec3 objectNormal = normalize(bladeFace + bladeAcross * bladeSide * uRounding);

        // A blade is the colour of the moss it grows out of, the same
        // photograph the ground wears, read soft enough that a clump shares
        // a colour. It lightens toward the tip, and darkens where something
        // shades the root or where it hangs down over the edge.
        vec3 bladeGround = uGrassBase;

        if (uTextured > 0.5)
          bladeGround = textureLod(uMoss, aRoot.xz * uScale * 1.6, uGrassLook.z).rgb * mix(0.5, 1.0, patches(aRoot * 3.2));

        vec3 bladeEnd = mix(bladeGround * uGrassLook.x, uGrassTip, uGrassLook.y);
        vec3 bladeColour = mix(bladeGround, bladeEnd, pow(bladeT, 1.3)) * aTone;
        bladeColour *= 1.0 - aSway.y * (1.0 - bladeT * 0.7);
        bladeColour *= 1.0 - clamp(bladeDroop * bladeT * uOverhang * 0.5, 0.0, uOverhang);
        vGrass = mix(bladeColour, uSeedHead, aKind * step(uHead.x, bladeT));
