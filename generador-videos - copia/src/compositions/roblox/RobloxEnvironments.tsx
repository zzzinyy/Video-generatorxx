import React from "react";
import {
  RobloxEntityPresence,
  RobloxEnvironmentType,
} from "../../types/video";

export const RobloxEnvironment: React.FC<{
  type: RobloxEnvironmentType;
  sceneFrame: number;
  entityPresence?: RobloxEntityPresence;
  elementColor?: string;
}> = ({ type, sceneFrame, entityPresence = "none", elementColor = "#a855f7" }) => {
  switch (type) {
    case "hill_town":
      return (
        <group>
          <hemisphereLight args={["#91a7c7", "#142033", 0.62]} />
          <fogExp2 attach="fog" args={["#26354b", 0.034]} />
          <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[48, 48]} />
            <meshStandardMaterial color="#38543d" roughness={0.96} />
          </mesh>
          {/* Cobblestone Main Street + Hillside Dirt Path */}
          <mesh position={[0, 0.02, -4.5]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[2.5, 21]} />
            <meshStandardMaterial color="#64748b" roughness={0.92} />
          </mesh>
          <mesh position={[0, 2.6, -18.8]} scale={[18, 4.4, 5.5]} receiveShadow>
            <sphereGeometry args={[1, 24, 16]} />
            <meshStandardMaterial color="#3b5e3c" roughness={1} />
          </mesh>
          <mesh position={[0, 1.5, -13.5]} rotation={[-0.45, 0, 0]}>
            <boxGeometry args={[1.35, 0.1, 7.2]} />
            <meshStandardMaterial color="#6b4f3a" roughness={0.95} />
          </mesh>

          {/* Streetlamps */}
          {[-1.55, 1.55].map((lx, idx) => (
            <group key={`lamp-${idx}`} position={[lx, 0, -2.6]}>
              <mesh position={[0, 1.45, 0]} castShadow>
                <cylinderGeometry args={[0.07, 0.09, 2.9, 8]} />
                <meshStandardMaterial color="#0f172a" />
              </mesh>
              <mesh position={[0, 2.95, 0]}>
                <boxGeometry args={[0.32, 0.36, 0.32]} />
                <meshStandardMaterial color="#fef08a" emissive="#facc15" emissiveIntensity={1.1} />
              </mesh>
              <pointLight position={[0, 2.8, 0.2]} intensity={1.1} color="#fde047" distance={6} />
            </group>
          ))}

          {[-10, -5, 0, 5, 10].map((x, i) => (
            <group key={`tree-${i}`} position={[x, 0, -2 - (i % 2) * 2]}>
              <mesh position={[0, 0.75, 0]} castShadow>
                <cylinderGeometry args={[0.16, 0.22, 1.5, 8]} />
                <meshStandardMaterial color="#3f312b" />
              </mesh>
              <mesh position={[0, 2.0, 0]} castShadow>
                <coneGeometry args={[1.0, 2.5, 7]} />
                <meshStandardMaterial color="#23463f" roughness={0.92} />
              </mesh>
              <mesh position={[0, 3.45, 0]} castShadow>
                <coneGeometry args={[0.68, 1.9, 7]} />
                <meshStandardMaterial color="#31584a" roughness={0.92} />
              </mesh>
            </group>
          ))}

          {[-7.5, -2.5, 2.5, 7.5]
            .flatMap((x, i) =>
              [-6.5, -10.5, -14.5].map((z, row) => ({ x, z, colorIndex: (i + row) % 4 }))
            )
            .map(({ x, z, colorIndex }, i) => (
              <group key={`house-${i}`} position={[x, 0, z]}>
                <mesh position={[0, 1.35, 0]} castShadow receiveShadow>
                  <boxGeometry args={[3.2, 2.7, 2.5]} />
                  <meshStandardMaterial
                    color={["#b9675b", "#d4a65f", "#718fa0", "#b8a076"][colorIndex]}
                    roughness={0.85}
                  />
                </mesh>
                <mesh position={[0, 3.0, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
                  <coneGeometry args={[2.3, 1.1, 4]} />
                  <meshStandardMaterial
                    color={["#49343a", "#584433", "#354658", "#51423b"][colorIndex]}
                  />
                </mesh>
                {[-0.8, 0.8].map((wx, wi) => (
                  <mesh key={wi} position={[wx, 1.75, 1.28]}>
                    <boxGeometry args={[0.45, 0.62, 0.06]} />
                    <meshStandardMaterial
                      color="#ffd78c"
                      emissive="#ffb84d"
                      emissiveIntensity={0.55}
                    />
                  </mesh>
                ))}
              </group>
            ))}

          <group position={[0, 0, -4.4]}>
            <mesh position={[0, 1.5, 0]} castShadow>
              <cylinderGeometry args={[0.42, 0.5, 3, 12]} />
              <meshStandardMaterial color="#80735c" roughness={0.8} />
            </mesh>
            <mesh position={[0, 3.25, 0.08]}>
              <cylinderGeometry args={[0.72, 0.72, 0.15, 20]} />
              <meshStandardMaterial color="#ded0a6" />
            </mesh>
            <mesh position={[0, 3.25, 0.17]}>
              <boxGeometry args={[0.06, 0.45, 0.04]} />
              <meshStandardMaterial color="#302a29" />
            </mesh>
            <mesh position={[0.15, 3.31, 0.17]} rotation={[0, 0, -0.5]}>
              <boxGeometry args={[0.34, 0.05, 0.04]} />
              <meshStandardMaterial color="#302a29" />
            </mesh>
          </group>

          {entityPresence === "hill_waver_entity" && (
            <group
              position={[0, 6.2, -17.8]}
              rotation={[0, 0, Math.sin(sceneFrame * 0.04) * 0.03]}
            >
              {/* Pale Bark Mask Head + Vertical Tear Streaks + Glowing White Eyes */}
              <mesh position={[0, 2.55, 0]} scale={[0.92, 1.28, 0.85]} castShadow>
                <sphereGeometry args={[1.05, 16, 14]} />
                <meshStandardMaterial color="#a89f8d" roughness={0.95} />
              </mesh>
              {[-0.36, 0.36].map((ex) => (
                <group key={ex}>
                  <mesh position={[ex, 2.0, 0.82]}>
                    <boxGeometry args={[0.14, 0.85, 0.06]} />
                    <meshBasicMaterial color="#1c1917" />
                  </mesh>
                  <mesh position={[ex, 2.68, 0.88]}>
                    <sphereGeometry args={[0.14, 12, 8]} />
                    <meshBasicMaterial color="#ffffff" />
                  </mesh>
                </group>
              ))}
              <pointLight position={[0, 2.65, 1.3]} intensity={1.4} color="#e0f2fe" distance={7} />
              {/* Tattered Tall Robe Body */}
              <mesh position={[0, 0.25, 0]} castShadow>
                <cylinderGeometry args={[0.85, 1.35, 4.4, 10]} />
                <meshStandardMaterial color="#575045" roughness={1} />
              </mesh>
              {/* Left Arm Down / Slightly Out */}
              <group position={[-1.05, 1.7, 0]} rotation={[0, 0, -0.35]}>
                <mesh position={[-0.45, -1.65, 0]} castShadow>
                  <boxGeometry args={[0.32, 3.6, 0.34]} />
                  <meshStandardMaterial color="#443e35" roughness={1} />
                </mesh>
              </group>
              {/* Iconic High Waving Right Arm + Pale Skeletal Bone Hand */}
              <group
                position={[1.0, 1.85, 0]}
                rotation={[0, 0, 2.45 + Math.sin(sceneFrame * 0.14) * 0.38]}
              >
                <mesh position={[0, -1.8, 0]} castShadow>
                  <boxGeometry args={[0.34, 3.8, 0.36]} />
                  <meshStandardMaterial color="#443e35" roughness={1} />
                </mesh>
                <group position={[0, -3.95, 0]}>
                  <mesh>
                    <boxGeometry args={[0.68, 0.72, 0.22]} />
                    <meshStandardMaterial color="#e7e5e4" roughness={0.65} />
                  </mesh>
                  {[-0.26, -0.09, 0.09, 0.26].map((fx) => (
                    <mesh key={fx} position={[fx, -0.58, 0]} rotation={[0, 0, fx * 0.35]}>
                      <cylinderGeometry args={[0.05, 0.07, 0.65, 6]} />
                      <meshStandardMaterial color="#f5f5f4" roughness={0.6} />
                    </mesh>
                  ))}
                </group>
              </group>
            </group>
          )}

          {entityPresence === "edge_giant_hands" &&
            [-1, 1].map((side) => (
              <group
                key={side}
                position={[side * 4.4, 4.2, -15.2]}
                rotation={[0, side * -0.08, side * -0.05]}
              >
                {[-1.5, -0.75, 0, 0.75, 1.5].map((fx, fi) => {
                  const curl = Math.sin(sceneFrame * 0.09 + fi * 0.6 + side) * 0.18;
                  return (
                    <group key={fi} position={[fx * 1.15, 0, 0]} rotation={[curl, 0, -fx * 0.06]}>
                      <mesh position={[0, 2.2, 0]} castShadow>
                        <cylinderGeometry args={[0.26, 0.34, 4.4, 8]} />
                        <meshStandardMaterial color="#d6d3d1" roughness={0.85} />
                      </mesh>
                      {/* Dark Fingernail Tip */}
                      <mesh position={[0, 4.45, 0.1]}>
                        <boxGeometry args={[0.32, 0.42, 0.24]} />
                        <meshStandardMaterial color="#292524" roughness={0.7} />
                      </mesh>
                    </group>
                  );
                })}
              </group>
            ))}

          {entityPresence === "giant_reveal_eyes" && (
            <group position={[0, 7.6, -16.2]}>
              {/* Massive Gaunt Skull Peeking Over Houses (Ref. 2 00:54 / 01:08) */}
              <mesh scale={[1.1, 1.35, 0.9]} castShadow>
                <sphereGeometry args={[3.9, 20, 16]} />
                <meshStandardMaterial color="#d6d3d1" roughness={0.92} />
              </mesh>
              {/* Dark Hair Strands Hanging Down */}
              {[-3.2, -2.5, 2.5, 3.2].map((hx, hi) => (
                <mesh key={hi} position={[hx, 1.6, 1.8]} rotation={[0, 0, (hi < 2 ? 0.12 : -0.12)]}>
                  <boxGeometry args={[0.35, 4.8, 0.3]} />
                  <meshStandardMaterial color="#1f2937" roughness={1} />
                </mesh>
              ))}
              {/* Hollow Sockets + Glowing Golden/White Horror Eyes */}
              {[-1.35, 1.35].map((ex) => (
                <group key={ex} position={[ex, 0.9, 3.05]}>
                  <mesh>
                    <sphereGeometry args={[0.72, 12, 10]} />
                    <meshBasicMaterial color="#09090b" />
                  </mesh>
                  <mesh position={[0, 0, 0.64]}>
                    <sphereGeometry args={[0.34, 12, 10]} />
                    <meshBasicMaterial color="#fef08a" />
                  </mesh>
                </group>
              ))}
              <pointLight position={[0, 1.0, 4.2]} intensity={2.4} color="#fde047" distance={14} />
              {/* Wide Grinning / Open Mouth */}
              <mesh position={[0, -1.6, 3.1]}>
                <boxGeometry args={[2.8, 1.3, 0.4]} />
                <meshBasicMaterial color="#09090b" />
              </mesh>
            </group>
          )}
        </group>
      );

    case "dark_cave":
      return (
        <group>
          <hemisphereLight args={["#30265d", "#070812", 0.35]} />
          <fogExp2 attach="fog" args={["#09051a", 0.045]} />
          <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[30, 30]} />
            <meshStandardMaterial color="#171425" roughness={0.94} />
          </mesh>
          <mesh position={[0, 5.5, -6]} scale={[12, 5.5, 2]} receiveShadow>
            <sphereGeometry args={[1, 24, 16]} />
            <meshStandardMaterial color="#211c35" roughness={0.96} side={2} />
          </mesh>
          {[
            { x: -3.2, y: 1.1, z: -3.4, c: "#a855f7" },
            { x: 2.8, y: 1.3, z: -4.4, c: "#22d3ee" },
            { x: 0.2, y: 1.5, z: -7.0, c: "#fb923c" },
            { x: -5.3, y: 0.8, z: -7.5, c: "#38bdf8" },
            { x: 5.0, y: 1.0, z: -6.4, c: "#c084fc" },
          ].map((crystal, i) => (
            <group
              key={i}
              position={[crystal.x, crystal.y, crystal.z]}
              rotation={[0.12, sceneFrame * (0.012 + i * 0.002), Math.sin(sceneFrame * 0.025 + i) * 0.08]}
            >
              <mesh castShadow>
                <octahedronGeometry args={[0.85 + (i % 2) * 0.25, 0]} />
                <meshStandardMaterial
                  color={crystal.c}
                  emissive={crystal.c}
                  emissiveIntensity={1.35}
                  metalness={0.25}
                  roughness={0.22}
                />
              </mesh>
              <pointLight color={crystal.c} intensity={1.5} distance={6} />
            </group>
          ))}
          <pointLight position={[-3, 3, -3]} intensity={1.8} color="#a855f7" distance={12} />
          <pointLight position={[3, 2.5, -5]} intensity={1.6} color="#22d3ee" distance={11} />
          <pointLight position={[0, 1.5, 1]} intensity={0.7} color="#fb923c" distance={8} />
          {entityPresence === "crystal_portal" && (
            <group position={[0, 2.6, -6.5]}>
              <mesh rotation={[0, sceneFrame * 0.02, 0]}>
                <torusGeometry args={[1.9, 0.14, 10, 42]} />
                <meshStandardMaterial color={elementColor} emissive={elementColor} emissiveIntensity={1.9} />
              </mesh>
              <mesh rotation={[Math.PI / 2, 0, sceneFrame * -0.02]}>
                <torusGeometry args={[1.35, 0.08, 10, 42]} />
                <meshStandardMaterial color="#22d3ee" emissive="#22d3ee" emissiveIntensity={1.5} />
              </mesh>
              <pointLight intensity={2.4} color={elementColor} distance={10} />
            </group>
          )}
        </group>
      );

    case "crystal_temple":
      return (
        <group>
          <hemisphereLight args={["#a5b4fc", "#111227", 0.42]} />
          <fogExp2 attach="fog" args={["#10142d", 0.028]} />
          <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[28, 28]} />
            <meshStandardMaterial color="#252744" metalness={0.18} roughness={0.5} />
          </mesh>
          {[-5.5, -2.8, 2.8, 5.5].map((x, i) => (
            <group key={i} position={[x, 2.5, -6]}>
              <mesh castShadow>
                <boxGeometry args={[0.75, 5, 0.8]} />
                <meshStandardMaterial color="#393957" metalness={0.25} roughness={0.42} />
              </mesh>
              <mesh position={[0, 2.65, 0]} castShadow>
                <boxGeometry args={[1.2, 0.35, 1.1]} />
                <meshStandardMaterial color="#7775a6" metalness={0.35} roughness={0.35} />
              </mesh>
            </group>
          ))}
          <group position={[0, 2.6, -7]}>
            <mesh rotation={[0, sceneFrame * 0.012, 0]}>
              <torusGeometry args={[2.1, 0.12, 10, 48]} />
              <meshStandardMaterial
                color={elementColor}
                emissive={elementColor}
                emissiveIntensity={1.7}
              />
            </mesh>
            <mesh rotation={[Math.PI / 2, 0, sceneFrame * -0.014]}>
              <torusGeometry args={[1.55, 0.08, 10, 48]} />
              <meshStandardMaterial color="#22d3ee" emissive="#22d3ee" emissiveIntensity={1.3} />
            </mesh>
            <mesh position={[0, 0, 0.2]} rotation={[0, sceneFrame * 0.02, 0]}>
              <octahedronGeometry args={[0.8, 0]} />
              <meshStandardMaterial
                color="#c084fc"
                emissive="#a855f7"
                emissiveIntensity={1.8}
                metalness={0.2}
                roughness={0.2}
              />
            </mesh>
            {Array.from({ length: 12 }, (_, i) => {
              const angle = (i / 12) * Math.PI * 2 + sceneFrame * 0.018;
              return (
                <mesh
                  key={i}
                  position={[Math.cos(angle) * 2.45, Math.sin(angle) * 1.45, 0.1]}
                >
                  <sphereGeometry args={[0.07, 8, 8]} />
                  <meshBasicMaterial color={i % 2 === 0 ? elementColor : "#e0f2fe"} />
                </mesh>
              );
            })}
          </group>
          {[-2.8, 0, 2.8].map((x, i) => (
            <mesh
              key={i}
              position={[x, 0.9, -3.6]}
              rotation={[0, sceneFrame * (i % 2 === 0 ? 0.015 : -0.015), 0.08]}
              castShadow
            >
              <octahedronGeometry args={[0.85, 0]} />
              <meshStandardMaterial
                color={i === 1 ? elementColor : "#22d3ee"}
                emissive={i === 1 ? elementColor : "#22d3ee"}
                emissiveIntensity={1.2}
                roughness={0.24}
              />
            </mesh>
          ))}
          <pointLight position={[0, 3, -6]} intensity={2.2} color={elementColor} distance={12} />
          <pointLight position={[-4, 2.5, -4]} intensity={1.4} color="#22d3ee" distance={10} />
          <pointLight position={[4, 2.5, -4]} intensity={1.35} color="#fb923c" distance={10} />
        </group>
      );

    case "night-town":
      return (
        <group>
          <hemisphereLight args={["#1e293b", "#0f172a", 0.45]} />
          <fog attach="fog" args={["#090d1e", 6, 26]} />

          {/* Cobblestone Street */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[32, 32]} />
            <meshStandardMaterial color="#1e293b" roughness={0.92} />
          </mesh>

          {/* Moon */}
          <mesh position={[-4.8, 7.8, -13]}>
            <sphereGeometry args={[1.15, 20, 20]} />
            <meshBasicMaterial color="#fef08a" />
          </mesh>

          {/* Street Lamps */}
          {[-3.2, 3.2].map((x, idx) => (
            <group key={idx} position={[x, 0, -2.5]}>
              <mesh position={[0, 2.0, 0]} castShadow>
                <cylinderGeometry args={[0.1, 0.14, 4.0, 10]} />
                <meshStandardMaterial color="#0f172a" metalness={0.6} />
              </mesh>
              <mesh position={[0, 4.1, 0]}>
                <boxGeometry args={[0.48, 0.55, 0.48]} />
                <meshStandardMaterial color="#fef08a" emissive="#facc15" emissiveIntensity={1.2} />
              </mesh>
              <pointLight position={[0, 3.8, 0.3]} intensity={2.2} color="#fde047" distance={9} />
            </group>
          ))}

          {/* Cozy Village Houses */}
          {[
            { x: -4.8, z: -7.0, c: "#b45309", roof: "#7c2d12" },
            { x: 0.0, z: -7.8, c: "#475569", roof: "#1e293b" },
            { x: 4.9, z: -7.0, c: "#9a3412", roof: "#451a03" },
          ].map((h, i) => (
            <group key={i} position={[h.x, 0, h.z]}>
              <mesh position={[0, 2.2, 0]} castShadow>
                <boxGeometry args={[3.8, 4.4, 3.4]} />
                <meshStandardMaterial color={h.c} roughness={0.85} />
              </mesh>
              <mesh position={[0, 5.1, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
                <coneGeometry args={[3.1, 1.8, 4]} />
                <meshStandardMaterial color={h.roof} roughness={0.8} />
              </mesh>
              <mesh position={[-0.85, 2.6, 1.72]}>
                <boxGeometry args={[0.8, 0.9, 0.08]} />
                <meshStandardMaterial color="#fde68a" emissive="#facc15" emissiveIntensity={0.85} />
              </mesh>
              <mesh position={[0.85, 2.6, 1.72]}>
                <boxGeometry args={[0.8, 0.9, 0.08]} />
                <meshStandardMaterial color="#fde68a" emissive="#facc15" emissiveIntensity={0.85} />
              </mesh>
            </group>
          ))}
        </group>
      );

    case "basement":
      return (
        <group>
          <hemisphereLight args={["#1c1917", "#09090b", 0.35]} />
          <fog attach="fog" args={["#09090b", 5, 18]} />

          {/* Concrete Basement Floor */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[20, 20]} />
            <meshStandardMaterial color="#27272a" roughness={0.95} />
          </mesh>

          {/* Brick / Concrete Back & Side Walls */}
          <mesh position={[0, 3.5, -5.2]} receiveShadow>
            <boxGeometry args={[16, 7, 0.4]} />
            <meshStandardMaterial color="#3f3f46" roughness={0.9} />
          </mesh>
          <mesh position={[-5.8, 3.5, 0]} receiveShadow>
            <boxGeometry args={[0.4, 7, 14]} />
            <meshStandardMaterial color="#27272a" roughness={0.9} />
          </mesh>

          {/* Hanging Swinging Lightbulb */}
          <group
            position={[0, 5.2, -1.2]}
            rotation={[0, 0, Math.sin(sceneFrame * 0.08) * 0.12]}
          >
            <mesh position={[0, -0.7, 0]}>
              <cylinderGeometry args={[0.03, 0.03, 1.4, 8]} />
              <meshStandardMaterial color="#09090b" />
            </mesh>
            <mesh position={[0, -1.45, 0]}>
              <sphereGeometry args={[0.18, 12, 12]} />
              <meshBasicMaterial color="#fef08a" />
            </mesh>
            <pointLight position={[0, -1.6, 0]} intensity={2.8} color="#fde047" distance={11} />
          </group>

          {/* Wooden Staircase in Background */}
          {[0, 1, 2, 3, 4].map((step) => (
            <mesh
              key={step}
              position={[-3.4, 0.35 + step * 0.55, -3.2 - step * 0.42]}
              castShadow
            >
              <boxGeometry args={[2.2, 0.35, 0.65]} />
              <meshStandardMaterial color="#78350f" roughness={0.85} />
            </mesh>
          ))}

          {/* Cardboard Crates & Metal Pipes */}
          <mesh position={[2.6, 0.65, -3.5]} castShadow>
            <boxGeometry args={[1.3, 1.3, 1.3]} />
            <meshStandardMaterial color="#b45309" roughness={0.85} />
          </mesh>
          <mesh position={[3.6, 0.45, -2.0]} castShadow>
            <boxGeometry args={[0.9, 0.9, 0.9]} />
            <meshStandardMaterial color="#d97706" roughness={0.85} />
          </mesh>
          <mesh position={[0, 4.4, -4.8]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.16, 0.16, 14, 12]} />
            <meshStandardMaterial color="#64748b" metalness={0.7} roughness={0.35} />
          </mesh>
        </group>
      );

    case "school":
      return (
        <group>
          <hemisphereLight args={["#e0f2fe", "#94a3b8", 0.85]} />
          <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[26, 26]} />
            <meshStandardMaterial color="#e2e8f0" roughness={0.8} />
          </mesh>
          <mesh position={[0, 3.5, -5.5]} receiveShadow>
            <boxGeometry args={[18, 7, 0.4]} />
            <meshStandardMaterial color="#fef3c7" roughness={0.9} />
          </mesh>
          <group position={[0, 3.2, -5.35]}>
            {[-4, 0, 4].map((x, i) => (
              <mesh key={i} position={[x, 1.2, 0]}>
                <boxGeometry args={[2.2, 2.0, 0.12]} />
                <meshStandardMaterial color="#fbbf24" emissive="#fef08a" emissiveIntensity={0.6} />
              </mesh>
            ))}
          </group>
          <mesh position={[0, 3.1, -5.24]}>
            <boxGeometry args={[6.4, 2.6, 0.1]} />
            <meshStandardMaterial color="#14532d" roughness={0.7} />
          </mesh>
          <mesh position={[0, 1.75, -5.18]}>
            <boxGeometry args={[6.6, 0.14, 0.2]} />
            <meshStandardMaterial color="#b45309" />
          </mesh>
          {[-6.5, -5.4, -4.3].map((x, idx) => (
            <mesh key={idx} position={[x, 1.7, -4.8]} castShadow>
              <boxGeometry args={[0.95, 3.4, 0.8]} />
              <meshStandardMaterial color="#2563eb" roughness={0.5} />
            </mesh>
          ))}
          {[-2.2, 2.2].map((x, idx) => (
            <group key={idx} position={[x, 0, -1.5]}>
              <mesh position={[0, 0.85, 0]} castShadow>
                <boxGeometry args={[1.6, 0.12, 1.0]} />
                <meshStandardMaterial color="#d97706" />
              </mesh>
              <mesh position={[-0.65, 0.42, 0.35]}>
                <boxGeometry args={[0.1, 0.85, 0.1]} />
                <meshStandardMaterial color="#475569" />
              </mesh>
              <mesh position={[0.65, 0.42, 0.35]}>
                <boxGeometry args={[0.1, 0.85, 0.1]} />
                <meshStandardMaterial color="#475569" />
              </mesh>
            </group>
          ))}
        </group>
      );

    case "bank":
      return (
        <group>
          <hemisphereLight args={["#334155", "#1e293b", 0.8]} />
          <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[28, 28]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.35} metalness={0.15} />
          </mesh>
          <mesh position={[0, 4, -5.8]}>
            <boxGeometry args={[18, 8, 0.5]} />
            <meshStandardMaterial color="#334155" roughness={0.6} />
          </mesh>
          <group position={[0, 5.2, -5.6]}>
            {[-5, 0, 5].map((x, i) => (
              <mesh key={i} position={[x, 0, 0]}>
                <boxGeometry args={[2.5, 1.8, 0.12]} />
                <meshStandardMaterial color="#bfdbfe" emissive="#60a5fa" emissiveIntensity={0.5} />
              </mesh>
            ))}
          </group>
          <group position={[0, 2.6, -5.35]}>
            <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
              <cylinderGeometry args={[2.1, 2.1, 0.45, 24]} />
              <meshStandardMaterial color="#64748b" metalness={0.8} roughness={0.25} />
            </mesh>
            <mesh position={[0, 0, 0.28]} rotation={[Math.PI / 2, sceneFrame * 0.02, 0]}>
              <cylinderGeometry args={[0.8, 0.8, 0.18, 8]} />
              <meshStandardMaterial color="#facc15" metalness={0.85} roughness={0.2} />
            </mesh>
          </group>
          {[-4.2, 4.2].map((x, idx) => (
            <mesh key={idx} position={[x, 3.2, -4.6]} castShadow>
              <boxGeometry args={[0.9, 6.4, 0.9]} />
              <meshStandardMaterial color="#94a3b8" roughness={0.4} />
            </mesh>
          ))}
          <mesh position={[0, 0.65, -2.5]} castShadow>
            <boxGeometry args={[6.2, 1.3, 0.9]} />
            <meshStandardMaterial color="#1e293b" roughness={0.5} />
          </mesh>
        </group>
      );

    case "night-forest":
      return (
        <group>
          <hemisphereLight args={["#020617", "#14532d", 0.35]} />
          <fog attach="fog" args={["#020617", 3.5, 20]} />
          <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[32, 32]} />
            <meshStandardMaterial color="#0f291e" roughness={0.95} />
          </mesh>
          <mesh position={[4.5, 7.5, -12]}>
            <sphereGeometry args={[1.3, 20, 20]} />
            <meshBasicMaterial color="#fef08a" />
          </mesh>
          <pointLight position={[4.5, 7.5, -12]} intensity={0.9} color="#fef08a" distance={22} />

          {[
            [-4.8, -4.2],
            [-2.6, -6.2],
            [2.8, -5.6],
            [5.2, -3.5],
            [-5.6, 1.2],
            [5.5, 1.8],
          ].map(([x, z], idx) => (
            <group key={idx} position={[x, 0, z]}>
              <mesh position={[0, 1.3, 0]} castShadow>
                <boxGeometry args={[0.65, 2.6, 0.65]} />
                <meshStandardMaterial color="#451a03" roughness={0.9} />
              </mesh>
              <mesh position={[0, 3.2, 0]} castShadow>
                <boxGeometry args={[2.2, 2.0, 2.2]} />
                <meshStandardMaterial color="#14532d" roughness={0.85} />
              </mesh>
              <mesh position={[0, 4.7, 0]} castShadow>
                <boxGeometry args={[1.4, 1.4, 1.4]} />
                <meshStandardMaterial color="#166534" roughness={0.85} />
              </mesh>
            </group>
          ))}

          <group position={[0, 0, -2.2]}>
            <mesh position={[0, 0.15, 0]} rotation={[0, 0.5, 0]}>
              <boxGeometry args={[1.1, 0.25, 0.28]} />
              <meshStandardMaterial color="#78350f" />
            </mesh>
            <mesh position={[0, 0.45 + Math.sin(sceneFrame * 0.25) * 0.08, 0]}>
              <boxGeometry args={[0.5, 0.7, 0.5]} />
              <meshBasicMaterial color="#fb923c" />
            </mesh>
            <pointLight position={[0, 1.2, 0]} intensity={2.6} color="#f97316" distance={9} decay={1.5} />
          </group>
        </group>
      );

    case "cafe":
      return (
        <group>
          <hemisphereLight args={["#292524", "#451a03", 0.7]} />
          <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[26, 26]} />
            <meshStandardMaterial color="#78350f" roughness={0.8} />
          </mesh>
          <mesh position={[0, 3.5, -5.2]}>
            <boxGeometry args={[18, 7, 0.4]} />
            <meshStandardMaterial color="#fef3c7" roughness={0.9} />
          </mesh>
          <group position={[0, 3.6, -5.05]}>
            {[-5, 0, 5].map((x, i) => (
              <mesh key={i} position={[x, 0, 0]}>
                <boxGeometry args={[2.0, 1.6, 0.12]} />
                <meshStandardMaterial color="#fde68a" emissive="#fcd34d" emissiveIntensity={0.7} />
              </mesh>
            ))}
          </group>
          <mesh position={[0, 4.0, -4.9]}>
            <boxGeometry args={[4.4, 1.3, 0.16]} />
            <meshStandardMaterial color="#1e1b4b" emissive="#f43f5e" emissiveIntensity={0.45} />
          </mesh>
          <mesh position={[0, 0.7, -3.5]} castShadow>
            <boxGeometry args={[6.4, 1.4, 1.1]} />
            <meshStandardMaterial color="#451a03" roughness={0.6} />
          </mesh>
          <mesh position={[-1.4, 1.8, -3.5]} castShadow>
            <boxGeometry args={[1.1, 0.85, 0.75]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.7} roughness={0.25} />
          </mesh>
          {[-2.8, 2.8].map((x, idx) => (
            <group key={idx} position={[x, 0, 0.8]}>
              <mesh position={[0, 0.9, 0]} castShadow>
                <boxGeometry args={[1.3, 0.14, 1.3]} />
                <meshStandardMaterial color="#b45309" />
              </mesh>
              <mesh position={[0, 0.45, 0]}>
                <boxGeometry args={[0.22, 0.9, 0.22]} />
                <meshStandardMaterial color="#1e293b" />
              </mesh>
            </group>
          ))}
        </group>
      );

    case "house":
      return (
        <group>
          <hemisphereLight args={["#bae6fd", "#d6d3d1", 0.8]} />
          <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[24, 24]} />
            <meshStandardMaterial color="#d6d3d1" roughness={0.8} />
          </mesh>
          <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[5.5, 4]} />
            <meshStandardMaterial color="#38bdf8" roughness={0.9} />
          </mesh>
          <mesh position={[0, 3.5, -5]}>
            <boxGeometry args={[16, 7, 0.4]} />
            <meshStandardMaterial color="#e0f2fe" />
          </mesh>
          <group position={[0, 3.6, -4.85]}>
            <mesh>
              <boxGeometry args={[2.8, 2.0, 0.12]} />
              <meshBasicMaterial color="#7dd3fc" />
            </mesh>
            <mesh position={[0, 0, 0.07]}>
              <boxGeometry args={[2.6, 1.8, 0.05]} />
              <meshStandardMaterial color="#fde68a" emissive="#fcd34d" emissiveIntensity={0.8} />
            </mesh>
          </group>
          <pointLight position={[0, 3.6, -4.6]} intensity={1.2} color="#fde68a" distance={6} />
          <group position={[-3.4, 0, -3.2]}>
            <mesh position={[0, 0.4, 0]} castShadow>
              <boxGeometry args={[2.2, 0.6, 3.0]} />
              <meshStandardMaterial color="#9a3412" />
            </mesh>
            <mesh position={[0, 0.78, 0.2]}>
              <boxGeometry args={[2.0, 0.25, 2.5]} />
              <meshStandardMaterial color="#ef4444" />
            </mesh>
            <mesh position={[0, 0.92, -1.0]}>
              <boxGeometry args={[1.4, 0.22, 0.65]} />
              <meshStandardMaterial color="#ffffff" />
            </mesh>
          </group>
          <group position={[3.2, 0, -3.5]}>
            <mesh position={[0, 0.85, 0]} castShadow>
              <boxGeometry args={[2.2, 0.14, 1.1]} />
              <meshStandardMaterial color="#78350f" />
            </mesh>
            <mesh position={[0, 1.45, -0.25]}>
              <boxGeometry args={[1.3, 0.85, 0.12]} />
              <meshStandardMaterial color="#0f172a" emissive="#38bdf8" emissiveIntensity={0.35} />
            </mesh>
            <pointLight position={[3.2, 1.45, -3.3]} intensity={0.8} color="#38bdf8" distance={4} />
          </group>
        </group>
      );

    case "city":
    default:
      return (
        <group>
          <hemisphereLight args={["#1e293b", "#0f172a", 0.7]} />
          <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[32, 32]} />
            <meshStandardMaterial color="#1e293b" roughness={0.9} />
          </mesh>
          <mesh position={[0, 0.1, -3.8]} receiveShadow>
            <boxGeometry args={[24, 0.2, 4.5]} />
            <meshStandardMaterial color="#94a3b8" roughness={0.85} />
          </mesh>
          {[-2.4, -1.2, 0, 1.2, 2.4].map((x, idx) => (
            <mesh key={idx} position={[x, 0.02, 1.0]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[0.65, 2.4]} />
              <meshBasicMaterial color="#f8fafc" />
            </mesh>
          ))}
          {[
            { x: -5.2, h: 7.5, c: "#3b82f6" },
            { x: -1.8, h: 9.2, c: "#ef4444" },
            { x: 1.9, h: 6.8, c: "#10b981" },
            { x: 5.4, h: 8.4, c: "#f59e0b" },
          ].map((b, idx) => (
            <group key={idx} position={[b.x, b.h / 2, -7.2]}>
              <mesh castShadow receiveShadow>
                <boxGeometry args={[3.0, b.h, 3.2]} />
                <meshStandardMaterial color={b.c} roughness={0.7} />
              </mesh>
              <mesh position={[0, 0.5, 1.62]}>
                <boxGeometry args={[2.0, b.h * 0.55, 0.08]} />
                <meshBasicMaterial color="#bae6fd" />
              </mesh>
              <group position={[0, b.h * 0.25, 1.63]}>
                {[-1, 0, 1].map((wx, wi) => (
                  <mesh key={wi} position={[wx, 0, 0]}>
                    <boxGeometry args={[0.5, 0.5, 0.04]} />
                    <meshStandardMaterial color="#fde68a" emissive="#fcd34d" emissiveIntensity={0.6} />
                  </mesh>
                ))}
                {[-1, 0, 1].map((wx, wi) => (
                  <mesh key={wi + 10} position={[wx, 0.7, 0]}>
                    <boxGeometry args={[0.5, 0.5, 0.04]} />
                    <meshStandardMaterial color="#fde68a" emissive="#fcd34d" emissiveIntensity={0.6} />
                  </mesh>
                ))}
              </group>
            </group>
          ))}
        </group>
      );
  }
};
