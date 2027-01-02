// The types of stream-metadata.schema.json, generated from it.

/** The UUID of the SEI messages ("user data unregistered", payload type 5) that carry StreamMetadata */
export type StreamMetadataUuid = 'bda38ffc-5769-40bf-b523-ff792f342b65';

/**
 * What floorplan-tracker embeds in its H.264 streams: one JSON object (UTF-8) with every frame, in an SEI message "user data unregistered" (payload type 5) with the UUID bda38ffc-5769-40bf-b523-ff792f342b65, in front of the frame's picture. Other SEI messages, e.g. the encoder's own, have other UUIDs. Names (rooms, doors, devices, states) are those set up in the tracker; nothing here is meant to be shown as a sentence. null always means: not known, or there is none.
 */
export type StreamMetadata = CameraMetadata | PlanMetadata | PersonMetadata;
/**
 * A point in time: milliseconds since 1970-01-01 UTC, as `Date.now()`.
 */
export type Time = number;
/**
 * member: of the household. guest: somebody who has a name, but does not live here. unknown: not recognized (yet).
 */
export type PersonKind = 'member' | 'guest' | 'unknown';
/**
 * [x, y, width, height] of an upright rectangle; units as Point.
 */
export type Box = [number, number, number, number];
/**
 * [x, y] in the picture: 0, 0 is its top left corner, 1, 1 its bottom right one, whatever size it is shown in. May lie a little outside of 0..1 (somebody half out of the picture).
 */
export type Point = [number, number];
/**
 * What somebody in view is doing. standing: also sitting or lying, slower than 0.3 m/s.
 */
export type Movement = 'standing' | 'walking';
/**
 * [width, height] in pixels.
 */
export type SizePx = [number, number];
/**
 * Corners of an area, in order. Closed: the last one connects to the first.
 */
export type Polygon = Point[];

/**
 * With every frame of a camera stream.
 */
export type CameraMetadata = {
  /**
   * Version of this format. It is raised when a field goes away or changes its meaning. New fields and new values of an enum come without that: ignore what you do not know.
   */
  v: 1;
  /**
   * Which of the three shapes this is.
   */
  kind: 'camera';
  /**
   * The stream's name, `cam/<camera>`. The same on the path with overlays and on the one without (`clean/…`).
   */
  stream: string;
  /**
   * The tracker's local time is this much ahead of UTC then: for the times of day that it writes on its streams.
   */
  utcOffsetMinutes: number;
  /**
   * The moment that the picture shows, by the tracker's clock, with the cameras' known delays taken off. The stream keeps its frame rate by repeating pictures: a repeated one has the `t` of the first. For display, go by the frame this came with, not by this time.
   */
  t: Time;
  /**
   * The camera is in night mode (infrared, no colors).
   */
  night: boolean;
  /**
   * Everybody in the picture.
   */
  people: CameraPerson[];
  /**
   * What was detected, but does not count as a person (yet).
   */
  candidates: Candidate[];
  /**
   * The rooms this camera looks at, and their sub-areas.
   */
  rooms: RoomState[];
  /**
   * State of every door that something reports (a contact, a camera's door sensor, a hint), by the door's name: true = open or moving, false = closed. A door that is missing here: nobody knows.
   */
  doors: {
    [k: string]: boolean;
  };
  /**
   * State of every device part that belongs to this picture.
   */
  devices: DeviceState[];
  /**
   * With every keyframe (by default one a second), and when something other than `trails` has changed: keep it until the next one.
   */
  scene?: CameraScene;
};
/**
 * Somebody in a camera's picture.
 */
export type CameraPerson = {
  /**
   * Number of this person in this camera's picture, from coming into view until they leave it. Never used for two people at once.
   */
  track: number;
  /**
   * The number the tracker shows them with (`#12`), the same on every stream as long as it is known to be the same person. null: too new to have one.
   */
  id: number | null;
  /**
   * null: too new to say anything of.
   */
  who: Who | null;
  /**
   * How sure it is that they are `who`. 0 while they are not recognized.
   */
  identityConfidence: number;
  /**
   * Who it might be, while `who.uuid` is null.
   */
  maybe: Guess | null;
  /**
   * The box around them.
   */
  box: Box;
  /**
   * Where they touch the floor: the middle of the box's lower edge. Add it, where `detected`, to the trail (`scene.trails`).
   */
  foot: Point;
  /**
   * Found in this very picture. false: the box is from before, because they are hidden for a moment, or because they are not recognizable as a person any more (under a blanket), but nobody has left that spot.
   */
  detected: boolean;
  /**
   * How fast `foot` moves, per second, in units of the picture. About [0, 0] when standing. The tracker draws an arrow to where they will be in 0.7 s.
   */
  velocity: Point;
  /**
   * null: cannot be said, because `who` is null or the camera is not calibrated.
   */
  activity: Movement | null;
  /**
   * Body height in meters, as measured. null: not measured (yet).
   */
  heightM: number | null;
  /**
   * The room they are in, by its name in the tracker. null: cannot be said.
   */
  room: string | null;
  /**
   * Sub-areas of that room they are in (`sofa`), by name. Usually empty or one.
   */
  areas: string[];
};
/**
 * Who somebody is.
 */
export type Who = {
  /**
   * The uuid they go by: `uuid` once they are recognized, before that one made up for this visit. To tell people apart from frame to frame.
   */
  key: string;
  /**
   * Earlier values of `key` for the same person, e.g. from before they were recognized. Usually empty.
   */
  aliases: string[];
  /**
   * Their own, lasting uuid. null: not recognized.
   */
  uuid: string | null;
  /**
   * Their name. null: not recognized, or without one.
   */
  name: string | null;
  /**
   * Member, guest, or not recognized.
   */
  kind: PersonKind;
  /**
   * The color the tracker draws them in (`#rrggbb`), the same on every stream.
   */
  color: string;
};
/**
 * Who it might be, while that is not sure enough to name them.
 */
export type Guess = {
  /**
   * Their name.
   */
  name: string;
  /**
   * How likely it is them.
   */
  confidence: number;
};
/**
 * Something detected that does not count as a person (yet).
 */
export type Candidate = {
  /**
   * Where.
   */
  box: Box;
  /**
   * How sure the detector is.
   */
  score: number;
};
/**
 * Whether a room, or a sub-area of one, is in use.
 */
export type RoomState = {
  /**
   * The room's, or the sub-area's name.
   */
  name: string;
  /**
   * The room a sub-area belongs to. null: it is a room.
   */
  parent: string | null;
  /**
   * Somebody is in there, seen or not. null: cannot be said.
   */
  occupied: boolean | null;
  /**
   * How likely somebody is in there.
   */
  confidence: number;
};
/**
 * A device's part and what it is doing (`dishwasher`, `running`, `on`).
 */
export type DeviceState = {
  /**
   * The device's name.
   */
  device: string;
  /**
   * The part's name.
   */
  part: string;
  /**
   * One of the states set up for this part, by name (`on`, `open`). null: unknown.
   */
  state: string | null;
  /**
   * What it looks like right now, by the same names. Not the same as `state` for the moment that a change has to last before it counts. null: cannot be said.
   */
  looks: string | null;
  /**
   * In its first state, the one in which nothing is going on (`off`, `closed`). null: unknown.
   */
  atRest: boolean | null;
  /**
   * Somebody or something is in front of it: `state` is the last one seen.
   */
  occluded: boolean;
};
/**
 * What rarely changes in a camera's picture.
 */
export type CameraScene = {
  /**
   * The camera's name.
   */
  camera: string;
  /**
   * The camera's picture. The stream may be scaled down from it; sizes of lines and text in the tracker's own overlays go by this one.
   */
  sizePx: SizePx;
  /**
   * What the stream with overlays shows of all this, by the names of the tracker's switches: `tracks`, `heading`, `candidates`, `labels`, `trails`, `paths`, `zones` (doors), `ignore`, `sensors` (door sensors), `devices`, `tiles`, `grid`, `status` (the line at the bottom), `time` (in it). Names may be added. All of it is here either way, but for `grid`.
   */
  overlays: string[];
  /**
   * The rooms this camera looks at, and their sub-areas: those that have an outline on the floor plan, if the camera's place is known (a full calibration), and those drawn on its picture. One that is partly hidden can come in several pieces with the same name. The tracker's own overlays do not show them on cameras.
   *
   * Items: A room or a sub-area in the picture.
   */
  outlines: {
    /**
     * Its name, as in `rooms` outside of `scene`.
     */
    name: string;
    /**
     * The room a sub-area belongs to. null: it is a room.
     */
    parent: string | null;
    /**
     * Its floor, as far as the camera sees it; or as drawn on the camera's picture.
     */
    polygon: Polygon;
  }[];
  /**
   * For those you have no trail of yet, because you have just started to watch: up to half a second before this picture. Go on with `foot`. Theirs is over once they are no longer in `people`.
   *
   * Items: Where somebody in the picture walked in the last 5 s.
   */
  trails: {
    /**
     * Whose: see `CameraPerson.track`.
     */
    track: number;
    /**
     * Where their feet were, oldest first.
     */
    points: Point[];
    /**
     * When, for each of the points: the tracker lets them fade out in 5 s.
     */
    times: Time[];
  }[];
  /**
   * Parts of the picture that the detector looks at one by one. Empty: the whole picture.
   */
  tiles: Box[];
  /**
   * The floor as a grid, to check the calibration. null: switched off (`overlays` without `grid`).
   */
  grid: FloorGrid | null;
  /**
   * The rooms it looks at.
   */
  rooms: string[];
  /**
   * The floor plan it is placed on. null: none.
   */
  plan: string | null;
  /**
   * The picture has its lens distortion taken out. Everything here fits the picture either way.
   */
  lensCorrected: boolean;
  /**
   * Doors in view. Empty if the camera is not calibrated. One that is partly hidden can come in several pieces with the same name.
   *
   * Items: A door's floor in the picture.
   */
  doors: {
    /**
     * The door's name, as in `doors` outside of `scene`.
     */
    name: string;
    /**
     * A way out of the home.
     */
    exterior: boolean;
    /**
     * The floor in the doorway.
     */
    polygon: Polygon;
  }[];
  /**
   * Areas in which nobody is looked for (a coat, a poster).
   */
  ignore: Polygon[];
  /**
   * Empty: this camera watches no door.
   *
   * Items: The area in which the camera watches a door.
   */
  doorSensors: {
    /**
     * The door's name, as in `doors` outside of `scene`.
     */
    door: string;
    /**
     * The area.
     */
    polygon: Polygon;
  }[];
  /**
   * Empty: this camera watches no device.
   *
   * Items: The area in which the camera watches a device's part.
   */
  devices: {
    /**
     * The device's name.
     */
    device: string;
    /**
     * The part's name; its state is in `devices` outside of `scene`.
     */
    part: string;
    /**
     * The area.
     */
    polygon: Polygon;
  }[];
  /**
   * Who has just gone out of view, and which way.
   */
  paths: Path[];
  /**
   * How long a path stays drawn after `endedAt`.
   */
  keepMs: number;
};
/**
 * The floor as a grid in the camera's picture. Every line is a list of points: straight lines are curved in a fisheye picture.
 */
export type FloorGrid = {
  /**
   * Every meter.
   */
  meters: Point[][];
  /**
   * In between.
   */
  halfMeters: Point[][];
  /**
   * 1.7 m up from every point that the camera was calibrated with. Empty: its height is not known.
   */
  posts: Point[][];
};
/**
 * Where somebody went who has just gone out of view. The tracker lets it fade out in `keepMs`.
 */
export type Path = {
  /**
   * Who: see `Who.key`. null: unknown.
   */
  key: string | null;
  /**
   * Their name. null: not recognized.
   */
  name: string | null;
  /**
   * See `Who.color`; gray for somebody nobody knows.
   */
  color: string;
  /**
   * When they were last seen on it.
   */
  endedAt: Time;
  /**
   * The way, oldest first.
   */
  points: Point[];
};
/**
 * With every frame of a floor plan stream.
 */
export type PlanMetadata = {
  /**
   * Version of this format. It is raised when a field goes away or changes its meaning. New fields and new values of an enum come without that: ignore what you do not know.
   */
  v: 1;
  /**
   * Which of the three shapes this is.
   */
  kind: 'plan';
  /**
   * The stream's name, `plan/<plan>`. The same on the path with overlays and on the one without (`clean/…`).
   */
  stream: string;
  /**
   * The tracker's local time is this much ahead of UTC then: for the times of day that it writes on its streams.
   */
  utcOffsetMinutes: number;
  /**
   * The moment that the picture shows, by the tracker's clock, with the cameras' known delays taken off. The stream keeps its frame rate by repeating pictures: a repeated one has the `t` of the first. For display, go by the frame this came with, not by this time.
   */
  t: Time;
  /**
   * Everybody a camera sees on this plan right now.
   */
  people: PlanPerson[];
  /**
   * Everybody believed to be on this plan, but out of sight.
   */
  occupants: Occupant[];
  /**
   * Every room and sub-area of this plan.
   */
  rooms: RoomState[];
  /**
   * State of every door that something reports (a contact, a camera's door sensor, a hint), by the door's name: true = open or moving, false = closed. A door that is missing here: nobody knows.
   */
  doors: {
    [k: string]: boolean;
  };
  /**
   * State of every device part that belongs to this picture.
   */
  devices: DeviceState[];
  /**
   * With every keyframe (by default one a second), and when something other than `trails` has changed: keep it until the next one.
   */
  scene?: PlanScene;
};
/**
 * Somebody a camera sees, on the plan.
 */
export type PlanPerson = {
  /**
   * The number the tracker shows them with (`#12`), the same on every stream as long as it is known to be the same person.
   */
  id: number;
  /**
   * Who they are.
   */
  who: Who;
  /**
   * How sure it is that they are `who`. 0 while they are not recognized.
   */
  identityConfidence: number;
  /**
   * Who it might be, while `who.uuid` is null.
   */
  maybe: Guess | null;
  /**
   * Where they stand. Add it to the trail (`scene.trails`), at most five times a second.
   */
  at: Point;
  /**
   * The same in meters, as in the tracker's other interfaces.
   */
  positionM: [number, number];
  /**
   * Standing or walking.
   */
  activity: Movement;
  /**
   * Where they walk to on the plan: 0 up, 90 right. null: standing.
   */
  headingDeg: number | null;
  /**
   * Meters per second. null: not known.
   */
  speedMps: number | null;
  /**
   * Body height in meters, as measured. null: not measured (yet).
   */
  heightM: number | null;
  /**
   * The room they are in, by its name in the tracker. null: cannot be said.
   */
  room: string | null;
  /**
   * Sub-areas of that room they are in (`sofa`), by name. Usually empty or one.
   */
  areas: string[];
  /**
   * The cameras that see them.
   */
  cameras: string[];
};
/**
 * Somebody who is out of sight, in the room they are believed to be in.
 */
export type Occupant = {
  /**
   * null: somebody nobody knows.
   */
  uuid: string | null;
  /**
   * Their name. null: somebody nobody knows.
   */
  name: string | null;
  /**
   * See there.
   */
  kind: PersonKind;
  /**
   * See `Who.color`; gray for somebody nobody knows.
   */
  color: string;
  /**
   * The room.
   */
  room: string;
  /**
   * How likely they are in there.
   */
  confidence: number;
  /**
   * Since when. null: not known.
   */
  since: Time | null;
  /**
   * Where the tracker draws them: somewhere free in that room, not where they are.
   */
  at: Point;
};
/**
 * What rarely changes on a plan.
 */
export type PlanScene = {
  /**
   * The plan's name.
   */
  plan: string;
  /**
   * The plan's drawing. The stream may be scaled from it.
   */
  sizePx: SizePx;
  /**
   * What the stream with overlays shows of all this, by the names of the tracker's switches: `people`, `labels`, `trails`, `occupants`, `paths`, `zones` (doors), `doors` (their states), `rooms`, `room_occupancy`, `sensors` (door sensors), `devices`, `coverage`, `cameras`, `status` (the line at the bottom), `time` (in it). Names may be added. All of it is here either way.
   */
  overlays: string[];
  /**
   * For those you have no trail of yet, because you have just started to watch: up to half a second before this picture. Go on with `at`. Theirs is over once they are no longer in `people`.
   *
   * Items: Where somebody a camera sees walked lately.
   */
  trails: {
    /**
     * Whose: see `PlanPerson.id`.
     */
    id: number;
    /**
     * Oldest first: the last 50, five a second.
     */
    points: Point[];
  }[];
  /**
   * Width and height of the whole drawing in meters, to turn a Point into meters. null: the plan has no scale yet.
   */
  sizeM: [number, number] | null;
  /**
   * Only those that have an outline.
   *
   * Items: The outline of a room or a sub-area.
   */
  rooms: {
    /**
     * Its name, as in `rooms` outside of `scene`.
     */
    name: string;
    /**
     * The room a sub-area belongs to. null: it is a room.
     */
    parent: string | null;
    /**
     * The outline.
     */
    polygon: Polygon;
  }[];
  /**
   * Every door of this plan.
   *
   * Items: A door's floor on the plan.
   */
  doors: {
    /**
     * The door's name, as in `doors` outside of `scene`.
     */
    name: string;
    /**
     * A way out of the home.
     */
    exterior: boolean;
    /**
     * The floor in the doorway.
     */
    polygon: Polygon;
  }[];
  /**
   * The calibrated ones.
   *
   * Items: A camera on the plan.
   */
  cameras: {
    /**
     * The camera's name.
     */
    name: string;
    /**
     * Where it hangs.
     */
    at: Point;
    /**
     * The floor it sees, as a polygon. Empty: not known.
     */
    coverage: Point[];
  }[];
  /**
   * Doors that a camera watches.
   *
   * Items: Where the leaf of a door that a camera watches meets the floor.
   */
  doorSensors: {
    /**
     * The camera that watches it.
     */
    camera: string;
    /**
     * The door's name, as in `doors` outside of `scene`.
     */
    door: string;
    /**
     * From, to.
     */
    line: [Point, Point];
  }[];
  /**
   * Devices that have a place on this plan.
   *
   * Items: A device on the plan.
   */
  devices: {
    /**
     * The device's name; the states of its parts are in `devices` outside of `scene`.
     */
    device: string;
    /**
     * `dishwasher`, `washer`, `dryer`, `stove`, `oven`, `fridge`, `light`, `generic`; more may come.
     */
    icon: string;
    /**
     * Where it stands.
     */
    at: Point;
  }[];
  /**
   * Who has just gone out of view, and which way.
   */
  paths: Path[];
  /**
   * How long a path stays drawn after `endedAt`.
   */
  keepMs: number;
};
/**
 * With every frame of a person stream. Everything that the English subtitles say is made of this.
 */
export type PersonMetadata = {
  /**
   * Version of this format. It is raised when a field goes away or changes its meaning. New fields and new values of an enum come without that: ignore what you do not know.
   */
  v: 1;
  /**
   * Which of the three shapes this is.
   */
  kind: 'person';
  /**
   * The stream's name, `person/<name or uuid>`.
   */
  stream: string;
  /**
   * The tracker's local time is this much ahead of UTC then: for the times of day that it writes on its streams.
   */
  utcOffsetMinutes: number;
  /**
   * The moment that the picture shows, by the tracker's clock, with the camera's known delay taken off; while it is black (`view` null), the time now. A repeated picture has the `t` of the first. For display, go by the frame this came with, not by this time.
   */
  t: Time;
  /**
   * Whom this stream follows.
   */
  who: Who;
  /**
   * Who it might be, while `who.uuid` is null.
   */
  maybe: Guess | null;
  /**
   * What they are doing, in the same words as on the tracker's automation endpoint. standing (also sitting or lying) and walking: a camera sees them, or nobody has left the spot where it last did (`view.detected` false). out of sight: at home, in `whereabouts.room`. away: out. unknown: cannot be said.
   */
  activity: 'standing' | 'walking' | 'out of sight' | 'away' | 'unknown';
  /**
   * null: no camera sees them, the picture is black. Once they are out of view, their last picture stays for a moment before that (set in the tracker): `view` and `t` stay with it.
   */
  view: View | null;
  /**
   * Where they are, also while a camera sees them. null: nothing is known of them (a visitor who is gone).
   */
  whereabouts: Whereabouts | null;
  /**
   * null: not since the tracker was started.
   */
  lastSeen: {
    /**
     * When.
     */
    t: Time;
    /**
     * Which camera.
     */
    camera: string;
  } | null;
  /**
   * Where they went lately, oldest first. Each one is listed for a few seconds (set in the tracker).
   */
  moves: Move[];
};
/**
 * What a person stream shows of them right now.
 */
export type View = {
  /**
   * The camera whose picture it is cut out of.
   */
  camera: string;
  /**
   * Found in this very picture. false: not recognizable as a person right now, but nobody has left that spot: still there.
   */
  detected: boolean;
  /**
   * How sure it is that the one in the picture is `who`.
   */
  identityConfidence: number;
  /**
   * Body height in meters, as measured. null: not measured (yet).
   */
  heightM: number | null;
  /**
   * The room they are in, by its name in the tracker. null: cannot be said.
   */
  room: string | null;
  /**
   * Sub-areas of that room they are in (`sofa`), by name. Usually empty or one.
   */
  areas: string[];
  /**
   * Why the picture is not shown as it is. null: it is.
   */
  redacted: Redaction | null;
};
/**
 * The picture is made unrecognizable.
 */
export type Redaction = {
  /**
   * blur: coarse blocks, blurred. black: nothing to be seen.
   */
  style: 'blur' | 'black';
  /**
   * nudity: some was seen, now or in the last seconds. checkUnavailable: the check for it does not work, so it is done to every picture.
   */
  reason: 'nudity' | 'checkUnavailable';
};
/**
 * Where somebody is, seen or not.
 */
export type Whereabouts = {
  /**
   * true: at home. false: out. null: cannot be said.
   */
  home: boolean | null;
  /**
   * The room they are in. null: out, or no room is at least 50 % likely.
   */
  room: string | null;
  /**
   * How likely it is that they are in `room`, or out. 0 when neither can be said.
   */
  confidence: number;
  /**
   * Since when. null: not known.
   */
  since: Time | null;
};
/**
 * From one room to another.
 */
export type Move = {
  /**
   * When.
   */
  t: Time;
  /**
   * null: from outside, they came home.
   */
  from: string | null;
  /**
   * null: outside, they left.
   */
  to: string | null;
};
