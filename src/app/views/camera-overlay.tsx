import './camera-overlay.css';

import { Signal } from '@preact/signals';
import { FunctionComponent } from 'preact';
import { useEffect, useState } from 'preact/hooks';

import type {
  CameraMetadata,
  CameraPerson,
  Point,
  Polygon,
} from '../../common/stream-metadata.js';
import {
  getPersonName,
  getPictureFacts,
  getPlaceLabel,
} from '../hooks/use-people.js';
import { getName, getStateName } from '../state/translation.js';
import { flags$ } from '../util/flags.js';
import { KnownMetadata } from '../util/stream-metadata.js';
import { getPercentage } from '../util/string.js';

// how long the trail of someone is
const TRAIL_TIME = 5000;

// how far into the future an arrow points, in seconds
const ARROW_TIME = 0.7;

// where there is no room for a label above a box
const TOP = 0.1;

const getPoints = (points: Point[]) =>
  points.map((point) => point.join(',')).join(' ');

const getPosition = ([x, y]: Point) => ({
  left: `${x * 100}%`,
  top: `${y * 100}%`,
});

const getCenter = (polygon: Polygon): Point => {
  const xs = polygon.map(([x]) => x);
  const ys = polygon.map(([, y]) => y);

  return [
    (Math.min(...xs) + Math.max(...xs)) / 2,
    (Math.min(...ys) + Math.max(...ys)) / 2,
  ];
};

/** What is drawn with coordinates from 0 to 1, over the whole picture. */
const Shapes: FunctionComponent = ({ children }) => (
  <svg
    className="overlay-shapes"
    preserveAspectRatio="none"
    viewBox="0 0 1 1"
  >
    {children}
  </svg>
);

/** A part of the picture and what it is, `isOpen` as far as that's known. */
const Area: FunctionComponent<{
  isOpen?: boolean;
  polygon: Polygon;
}> = ({ children, isOpen, polygon }) => (
  <div
    className="overlay-area"
    data-open={isOpen}
  >
    <Shapes>
      <polygon points={getPoints(polygon)} />
    </Shapes>
    {children ? (
      <span
        className="overlay-label"
        style={getPosition(getCenter(polygon))}
      >
        {children}
      </span>
    ) : null}
  </div>
);

/** A box around something, `children` is its label. */
const Box: FunctionComponent<{
  box: CameraPerson['box'];
  color?: string;
  isVague?: boolean;
}> = ({ box: [x, y, width, height], children, color, isVague = false }) => (
  <div
    className="overlay-box"
    data-end={x + width / 2 > 0.5 ? '' : undefined}
    data-top={y < TOP ? '' : undefined}
    data-vague={isVague ? '' : undefined}
    style={{
      ...getPosition([x, y]),
      color,
      height: `${height * 100}%`,
      width: `${width * 100}%`,
    }}
  >
    {children ? <span className="overlay-label">{children}</span> : null}
  </div>
);

/** The name of someone, or who it might be. Too new, there is none. */
const getLabel = ({ maybe, who }: CameraPerson) => {
  if (!who) return undefined;
  if (!who.uuid && maybe) return `${maybe.name}?`;

  return getPersonName(who);
};

/** Who is in the picture, one in each line. */
export const getPeopleLines = ({ people }: CameraMetadata): string =>
  people.flatMap((person) => getLabel(person) ?? []).join('\n');

const PersonBox: FunctionComponent<{ person: CameraPerson }> = ({ person }) => {
  const { areas, box, detected, room, who } = person;

  const label = getLabel(person);
  const details = [
    room ? getPlaceLabel({ areas, room }) : [],
    getPictureFacts(person),
  ].flat();

  return (
    <Box
      box={box}
      color={who?.color}
      isVague={!detected}
    >
      {label ? (
        <>
          <span className="overlay-name">{label}</span>
          {flags$.overlayDetails.value && details.length > 0 ? (
            <span className="overlay-details">{details.join(' · ')}</span>
          ) : null}
        </>
      ) : null}
    </Box>
  );
};

type Trail = {
  color?: string;
  steps: { at: Point; t: number }[];
  track: number;
};

/** Where everybody has just been, and the way of those who have left. */
const Trails: FunctionComponent<{ metadata: CameraMetadata }> = ({
  metadata: { people, scene, t },
}) => {
  const [trails, setTrails] = useState<Trail[]>([]);

  useEffect(
    () =>
      setTrails((last) =>
        people.map(({ foot, track, who }) => {
          const { steps = [] } =
            last.find((trail) => trail.track === track) ?? {};

          return {
            color: who?.color,
            steps: [
              ...steps.filter((step) => step.t > t - TRAIL_TIME),
              { at: foot, t },
            ],
            track,
          };
        }),
      ),
    [people, t],
  );

  return (
    <Shapes>
      {trails.map(({ color, steps, track }) => (
        <polyline
          key={track}
          points={getPoints(steps.map(({ at }) => at))}
          style={{ color }}
        />
      ))}
      {scene?.paths.map(({ color, endedAt, points }) => (
        <polyline
          key={`${endedAt} ${color}`}
          className="overlay-path"
          opacity={Math.max(0, 1 - (t - endedAt) / scene.keepMs)}
          points={getPoints(points)}
          style={{ color }}
        />
      ))}
    </Shapes>
  );
};

const Doors: FunctionComponent<{ metadata: CameraMetadata }> = ({
  metadata: { doors, scene },
}) => (
  <>
    {scene?.doors.map(({ name, polygon }, index) => (
      <Area
        // one door may have several parts
        key={index}
        isOpen={doors[name]}
        polygon={polygon}
      >
        {getName(name)}
      </Area>
    ))}
  </>
);

const Devices: FunctionComponent<{ metadata: CameraMetadata }> = ({
  metadata: { devices, scene },
}) => (
  <>
    {scene?.devices.map(({ device, part, polygon }) => {
      const { atRest, state } =
        devices.find(
          (other) => other.device === device && other.part === part,
        ) ?? {};

      return (
        <Area
          key={`${device} ${part}`}
          isOpen={typeof atRest === 'boolean' ? !atRest : undefined}
          polygon={polygon}
        >
          {/* a device with a single part may have the same name for both */}
          {[
            ...[...new Set([device, part])].map((name) => getName(name)),
            getStateName(state ?? 'unknown'),
          ].join(' · ')}
        </Area>
      );
    })}
  </>
);

/** How the tracker sees it: what isn't a person, and where it doesn't look. */
const Detection: FunctionComponent<{ metadata: CameraMetadata }> = ({
  metadata: { candidates, people, scene },
}) => (
  <>
    {scene?.ignore.map((polygon, index) => (
      <Area
        key={index}
        polygon={polygon}
      />
    ))}
    {scene?.doorSensors.map(({ door, polygon }) => (
      <Area
        key={door}
        polygon={polygon}
      >
        {getName(door)}
      </Area>
    ))}
    {candidates.map(({ box, score }, index) => (
      <Box
        key={index}
        isVague
        box={box}
      >
        {getPercentage(score)}
      </Box>
    ))}
    <Shapes>
      {people.map(({ foot: [x, y], track, velocity: [vx, vy], who }) => (
        <line
          key={track}
          style={{ color: who?.color }}
          x1={x}
          x2={x + vx * ARROW_TIME}
          y1={y}
          y2={y + vy * ARROW_TIME}
        />
      ))}
    </Shapes>
  </>
);

/** What the tracker sees in the picture of a camera, as far as it's wanted. */
export const CameraOverlay: FunctionComponent<{
  metadata$: Signal<KnownMetadata | undefined>;
}> = ({ metadata$ }) => {
  const { value: metadata } = metadata$;
  if (metadata?.kind !== 'camera') return null;

  return (
    <>
      {flags$.overlayDetection.value ? <Detection metadata={metadata} /> : null}
      {flags$.overlayDoors.value ? <Doors metadata={metadata} /> : null}
      {flags$.overlayDevices.value ? <Devices metadata={metadata} /> : null}
      {flags$.overlayTrails.value ? <Trails metadata={metadata} /> : null}
      {flags$.overlayPeople.value
        ? metadata.people.map((person) => (
            <PersonBox
              key={person.track}
              person={person}
            />
          ))
        : null}
    </>
  );
};
