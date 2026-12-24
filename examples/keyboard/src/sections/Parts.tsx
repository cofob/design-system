import { Heading, Text } from "@cofob/design-system-react";
import { find, keycapSets, materials, profiles, type Configuration } from "../config/options";
import { layerNames } from "../stage/layerNames";
import { layers, type LayerId } from "../stage/scene";
import { getSwitch } from "../switches/switches";

function getDescriptions(config: Configuration): Record<LayerId, string> {
  const keySwitch = getSwitch(config.switch);
  const profile = find(profiles, config.profile);
  return {
    keycaps: `PBT, 1.4 mm walls, ${profile.label.toLowerCase()}. The legends are dyed into the plastic. This set is ${find(keycapSets, config.keycaps).label.toLowerCase()}.`,
    switches: `${config.layout} × ${keySwitch.name}. You can pull each switch out with the tool in the box. No soldering.`,
    plate: `Aluminum, 1.5 mm, held by eight M2 screws. The engraving is on the left plate.`,
    board: `Hot-swap sockets, one controller on each half, and a USB-C port. Each half works alone.`,
    foam: `Polyethylene foam, 2.6 mm. It fills the space below the circuit board.`,
    case: `${find(materials, config.material).description}. The two inner feet set the tent angle, now ${config.tent}°.`,
  };
}

/** The steps of the exploded view, from the top to the bottom. The stage reads `data-layer`. */
export function Parts({ config }: { config: Configuration }) {
  const descriptions = getDescriptions(config);
  return (
    <section id="parts" className="chapter parts" aria-labelledby="parts-title">
      <div className="chapter__panel">
        <Heading level={2} size="xl" id="parts-title">
          Parts of one half
        </Heading>
        <ol className="parts__list">
          {layers.toReversed().map(({ id }) => (
            <li key={id} data-layer={id}>
              <Heading level={3} size="md">
                {layerNames[id]}
              </Heading>
              <Text tone="muted">{descriptions[id]}</Text>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
