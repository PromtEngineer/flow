import { describe, expect, test } from 'vitest';

import {
  collapseZoomEvents,
  createRecordingZoomEvent,
  remapZoomEventsToTimelineTime,
  zoomEventsToKeyframes
} from '../../src/renderer/features/recording/recording-zoom';
import type { RecordingZoomEvent, Section } from '../../src/shared/domain/project';

describe('recording-zoom', () => {
  test('createRecordingZoomEvent produces correct timestamp offset', () => {
    const event = createRecordingZoomEvent(10000, 12500, 2, 0.5, -0.3);
    expect(event.timestamp).toBe(2.5);
    expect(event.backgroundZoom).toBe(2);
    expect(event.backgroundPanX).toBe(0.5);
    expect(event.backgroundPanY).toBe(-0.3);
  });

  test('createRecordingZoomEvent normalizes out-of-range values', () => {
    const event = createRecordingZoomEvent(0, 1000, 10, -5, 5);
    expect(event.backgroundZoom).toBe(3);
    expect(event.backgroundPanX).toBe(-1);
    expect(event.backgroundPanY).toBe(1);
  });

  test('createRecordingZoomEvent clamps negative timestamps to zero', () => {
    const event = createRecordingZoomEvent(5000, 3000, 1, 0, 0);
    expect(event.timestamp).toBe(0);
  });

  test('collapseZoomEvents merges events within threshold', () => {
    const events: RecordingZoomEvent[] = [
      { timestamp: 0, backgroundZoom: 1, backgroundPanX: 0, backgroundPanY: 0 },
      { timestamp: 0.02, backgroundZoom: 1.2, backgroundPanX: 0, backgroundPanY: 0 },
      { timestamp: 0.04, backgroundZoom: 1.4, backgroundPanX: 0, backgroundPanY: 0 },
      { timestamp: 0.1, backgroundZoom: 1.6, backgroundPanX: 0, backgroundPanY: 0 }
    ];
    const result = collapseZoomEvents(events);
    expect(result).toHaveLength(2);
    expect(result[0].backgroundZoom).toBe(1.4);
    expect(result[1].backgroundZoom).toBe(1.6);
  });

  test('collapseZoomEvents preserves events spaced beyond threshold', () => {
    const events: RecordingZoomEvent[] = [
      { timestamp: 0, backgroundZoom: 1, backgroundPanX: 0, backgroundPanY: 0 },
      { timestamp: 0.1, backgroundZoom: 1.5, backgroundPanX: 0, backgroundPanY: 0 },
      { timestamp: 0.2, backgroundZoom: 2, backgroundPanX: 0, backgroundPanY: 0 }
    ];
    const result = collapseZoomEvents(events);
    expect(result).toHaveLength(3);
  });

  test('collapseZoomEvents handles empty and single-event arrays', () => {
    expect(collapseZoomEvents([])).toEqual([]);
    const single: RecordingZoomEvent[] = [
      { timestamp: 1, backgroundZoom: 2, backgroundPanX: 0, backgroundPanY: 0 }
    ];
    expect(collapseZoomEvents(single)).toEqual(single);
  });

  test('remapZoomEventsToTimelineTime maps events within sections', () => {
    const sections: Section[] = [
      {
        id: 's1',
        index: 0,
        label: 'Section 1',
        start: 0,
        end: 2,
        duration: 2,
        sourceStart: 5,
        sourceEnd: 7,
        takeId: 't1',
        transcript: '',
        imagePath: null
      }
    ];
    const events: RecordingZoomEvent[] = [
      { timestamp: 6, backgroundZoom: 2, backgroundPanX: 0.5, backgroundPanY: -0.5 }
    ];
    const result = remapZoomEventsToTimelineTime(events, sections);
    expect(result).toHaveLength(1);
    expect(result[0].timestamp).toBe(1);
    expect(result[0].backgroundZoom).toBe(2);
  });

  test('remapZoomEventsToTimelineTime drops events in trimmed gaps', () => {
    const sections: Section[] = [
      {
        id: 's1',
        index: 0,
        label: 'Section 1',
        start: 0,
        end: 1,
        duration: 1,
        sourceStart: 0,
        sourceEnd: 1,
        takeId: 't1',
        transcript: '',
        imagePath: null
      },
      {
        id: 's2',
        index: 1,
        label: 'Section 2',
        start: 1,
        end: 2,
        duration: 1,
        sourceStart: 5,
        sourceEnd: 6,
        takeId: 't1',
        transcript: '',
        imagePath: null
      }
    ];
    const events: RecordingZoomEvent[] = [
      { timestamp: 0.5, backgroundZoom: 1.5, backgroundPanX: 0, backgroundPanY: 0 },
      { timestamp: 3, backgroundZoom: 2, backgroundPanX: 0, backgroundPanY: 0 },
      { timestamp: 5.5, backgroundZoom: 2.5, backgroundPanX: 0, backgroundPanY: 0 }
    ];
    const result = remapZoomEventsToTimelineTime(events, sections);
    expect(result).toHaveLength(2);
    expect(result[0].timestamp).toBe(0.5);
    expect(result[1].timestamp).toBe(1.5);
  });

  test('zoomEventsToKeyframes produces valid Keyframe objects', () => {
    const events: RecordingZoomEvent[] = [
      { timestamp: 1, backgroundZoom: 2, backgroundPanX: 0.5, backgroundPanY: -0.3 },
      { timestamp: 3, backgroundZoom: 1, backgroundPanX: 0, backgroundPanY: 0 }
    ];
    const keyframes = zoomEventsToKeyframes(events, 100, 200);
    expect(keyframes).toHaveLength(2);
    expect(keyframes[0].time).toBe(1);
    expect(keyframes[0].backgroundZoom).toBe(2);
    expect(keyframes[0].pipX).toBe(100);
    expect(keyframes[0].pipY).toBe(200);
    expect(keyframes[0].sectionId).toBeNull();
    expect(keyframes[1].time).toBe(3);
    expect(keyframes[1].backgroundZoom).toBe(1);
  });
});
