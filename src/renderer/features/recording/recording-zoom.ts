import {
  normalizeBackgroundZoom,
  normalizeBackgroundPan,
  type Keyframe,
  type RecordingZoomEvent,
  type Section
} from '../../../shared/domain/project';

export function createRecordingZoomEvent(
  recordingStartMs: number,
  nowMs: number,
  zoom: number,
  panX: number,
  panY: number
): RecordingZoomEvent {
  return {
    timestamp: Math.max(0, (nowMs - recordingStartMs) / 1000),
    backgroundZoom: normalizeBackgroundZoom(zoom),
    backgroundPanX: normalizeBackgroundPan(panX),
    backgroundPanY: normalizeBackgroundPan(panY)
  };
}

export function collapseZoomEvents(
  events: RecordingZoomEvent[],
  minIntervalSec = 0.05
): RecordingZoomEvent[] {
  if (events.length <= 1) return [...events];

  const result: RecordingZoomEvent[] = [events[0]];
  for (let i = 1; i < events.length; i++) {
    const last = result[result.length - 1];
    if (events[i].timestamp - last.timestamp < minIntervalSec) {
      result[result.length - 1] = events[i];
    } else {
      result.push(events[i]);
    }
  }
  return result;
}

export function remapZoomEventsToTimelineTime(
  events: RecordingZoomEvent[],
  sections: Section[]
): RecordingZoomEvent[] {
  const remapped: RecordingZoomEvent[] = [];

  for (const event of events) {
    for (const section of sections) {
      if (event.timestamp >= section.sourceStart && event.timestamp < section.sourceEnd) {
        const fraction =
          section.sourceEnd > section.sourceStart
            ? (event.timestamp - section.sourceStart) / (section.sourceEnd - section.sourceStart)
            : 0;
        remapped.push({
          ...event,
          timestamp: section.start + fraction * (section.end - section.start)
        });
        break;
      }
    }
  }

  return remapped;
}

export function zoomEventsToKeyframes(
  events: RecordingZoomEvent[],
  defaultPipX = 0,
  defaultPipY = 0
): Keyframe[] {
  return events.map((event) => ({
    time: event.timestamp,
    pipX: defaultPipX,
    pipY: defaultPipY,
    pipVisible: false,
    cameraFullscreen: false,
    backgroundZoom: event.backgroundZoom,
    backgroundPanX: event.backgroundPanX,
    backgroundPanY: event.backgroundPanY,
    sectionId: null,
    autoSection: false
  }));
}
