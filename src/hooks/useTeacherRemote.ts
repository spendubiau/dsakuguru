import { useCallback, useEffect, useRef, useState } from 'react';
import type { RobotTaskMode } from '../data/curriculum';
import type { RobotAnimationState, RobotCostumeMode } from '../components/RobotStage3D';
import type { AssistantCastMode } from '../lib/prompts';

export type RemoteCommandAction =
  | 'start_presentation'
  | 'stop_session'
  | 'select_chapter'
  | 'select_task'
  | 'next_slide'
  | 'prev_slide'
  | 'select_slide'
  | 'toggle_slide_board'
  | 'narrate_slide'
  | 'resume_auto_slide'
  | 'toggle_mute'
  | 'toggle_camera'
  | 'toggle_auto_sync'
  | 'play_ice_breaking'
  | 'trigger_cute_gesture'
  | 'summon_robot'
  | 'toggle_costume'
  | 'robot_pose'
  | 'toggle_standby'
  | 'toggle_theme'
  | 'control_music'
  | 'open_panel'
  | 'start_attendance'
  | 'close_attendance'
  | 'pick_prayer_leader'
  | 'pick_random_quiz_student'
  | 'send_robot_command';

export interface RemoteMusicTrackOption {
  id: string;
  label: string;
}

export interface ClassroomRemoteState {
  chapterId: string;
  grade: number;
  chapterNumber: number;
  chapterTitle: string;
  taskMode: RobotTaskMode;
  activeSlideIndex: number;
  totalSlides: number;
  activeSlideTitle: string;
  isSlideOpen: boolean;
  isSummaryOpen?: boolean;
  isLkpdOpen?: boolean;
  isDebateMiniOpen?: boolean;
  isRoleplayTheaterOpen?: boolean;
  isIceBreakingOpen?: boolean;
  isInspirationGalleryOpen?: boolean;
  isCharacterPointsOpen?: boolean;
  isLive: boolean;
  isConnecting: boolean;
  isTeachingStandby?: boolean;
  isDay?: boolean;
  activeRobots?: AssistantCastMode;
  robotCostume?: RobotCostumeMode;
  isMusicPlaying?: boolean;
  activeMusicTrack?: string;
  musicTracks?: RemoteMusicTrackOption[];
  activeAttendanceClass?: string | null;
  classNames?: string[];
  pickedStudentName?: string | null;
  pickedStudentPurpose?: string | null;
  robotState: RobotAnimationState;
  statusMessage: string;
  isMuted: boolean;
  isCameraOn: boolean;
  autoSync: boolean;
  autoSlidePaused: boolean;
  activeGameId: string | null;
}

const ROOM_STORAGE_KEY = 'pak_guru_asari_room_code';

export function getOrCreateHostRoomCode(): string {
  try {
    const existing = sessionStorage.getItem(ROOM_STORAGE_KEY);
    if (existing && /^[A-Z0-9]{4,10}$/.test(existing)) {
      return existing;
    }
  } catch {
    // ignore storage restriction
  }
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 4; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  const code = `B2${suffix}`;
  try {
    sessionStorage.setItem(ROOM_STORAGE_KEY, code);
  } catch {
    // ignore
  }
  return code;
}

function buildRemoteWsUrl(role: 'host' | 'remote', roomCode: string): string {
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${proto}//${window.location.host}/ws/remote?role=${role}&room=${encodeURIComponent(
    roomCode
  )}`;
}

/**
 * Runs on the main Classroom Screen / Papan Interaktif Digital (Host) to broadcast live state
 * and execute commands sent wirelessly from the Teacher's Smartphone.
 */
export function useRemoteHostBridge(params: {
  roomCode: string;
  state: ClassroomRemoteState;
  onCommand: (action: RemoteCommandAction, payload: unknown) => void;
}) {
  const { roomCode, state, onCommand } = params;
  const [connectedRemotes, setConnectedRemotes] = useState(0);
  const [wsConnected, setWsConnected] = useState(false);

  const wsRef = useRef<WebSocket | null>(null);
  const stateRef = useRef<ClassroomRemoteState>(state);
  const onCommandRef = useRef(onCommand);

  useEffect(() => {
    stateRef.current = state;
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: 'state', payload: state }));
    }
  }, [state]);

  useEffect(() => {
    onCommandRef.current = onCommand;
  }, [onCommand]);

  useEffect(() => {
    if (!roomCode) return;
    let isDisposed = false;
    let reconnectTimer = 0;
    let heartbeatTimer = 0;

    const connect = () => {
      if (isDisposed) return;
      const ws = new WebSocket(buildRemoteWsUrl('host', roomCode));
      wsRef.current = ws;

      ws.onopen = () => {
        if (isDisposed || wsRef.current !== ws) return;
        setWsConnected(true);
        ws.send(JSON.stringify({ type: 'state', payload: stateRef.current }));
        window.clearInterval(heartbeatTimer);
        heartbeatTimer = window.setInterval(() => {
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ type: 'ping' }));
          }
        }, 18000);
      };

      ws.onmessage = (event) => {
        if (isDisposed || wsRef.current !== ws) return;
        try {
          const msg = JSON.parse(String(event.data)) as Record<string, unknown>;
          if (msg.type === 'pong') return;
          if (msg.type === 'init' || msg.type === 'presence') {
            setConnectedRemotes(Number(msg.remoteCount) || 0);
            if (ws.readyState === WebSocket.OPEN) {
              ws.send(JSON.stringify({ type: 'state', payload: stateRef.current }));
            }
          } else if (msg.type === 'command' && typeof msg.action === 'string') {
            onCommandRef.current(msg.action as RemoteCommandAction, msg.payload);
          }
        } catch {
          // ignore malformed packet
        }
      };

      ws.onclose = () => {
        window.clearInterval(heartbeatTimer);
        if (isDisposed || wsRef.current !== ws) return;
        setWsConnected(false);
        wsRef.current = null;
        reconnectTimer = window.setTimeout(connect, 2200);
      };

      ws.onerror = () => {
        ws.close();
      };
    };

    connect();

    return () => {
      isDisposed = true;
      window.clearTimeout(reconnectTimer);
      window.clearInterval(heartbeatTimer);
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, [roomCode]);

  return { connectedRemotes, wsConnected };
}

/**
 * Runs on the Teacher's Smartphone (Remote) to receive real-time classroom state
 * and send wireless commands to the Papan Interaktif Digital.
 */
export function useRemoteClientBridge(roomCode: string) {
  const [wsConnected, setWsConnected] = useState(false);
  const [hostOnline, setHostOnline] = useState(false);
  const [classroomState, setClassroomState] = useState<ClassroomRemoteState | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    const cleanRoom = roomCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (cleanRoom.length < 4) {
      setWsConnected(false);
      setHostOnline(false);
      setClassroomState(null);
      return;
    }

    let isDisposed = false;
    let reconnectTimer = 0;
    let heartbeatTimer = 0;

    const connect = () => {
      if (isDisposed) return;
      const ws = new WebSocket(buildRemoteWsUrl('remote', cleanRoom));
      wsRef.current = ws;

      ws.onopen = () => {
        if (isDisposed || wsRef.current !== ws) return;
        setWsConnected(true);
        setErrorMessage(null);
        window.clearInterval(heartbeatTimer);
        heartbeatTimer = window.setInterval(() => {
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ type: 'ping' }));
          }
        }, 18000);
      };

      ws.onmessage = (event) => {
        if (isDisposed || wsRef.current !== ws) return;
        try {
          const msg = JSON.parse(String(event.data)) as Record<string, unknown>;
          if (msg.type === 'pong') return;
          if (msg.type === 'init' || msg.type === 'presence' || msg.type === 'state') {
            if (typeof msg.hostOnline === 'boolean') {
              setHostOnline(msg.hostOnline);
            }
            if (msg.state && typeof msg.state === 'object') {
              setClassroomState(msg.state as ClassroomRemoteState);
            }
            setErrorMessage(null);
          } else if (msg.type === 'error' && typeof msg.message === 'string') {
            setErrorMessage(msg.message);
          }
        } catch {
          // ignore
        }
      };

      ws.onclose = () => {
        window.clearInterval(heartbeatTimer);
        if (isDisposed || wsRef.current !== ws) return;
        setWsConnected(false);
        wsRef.current = null;
        reconnectTimer = window.setTimeout(connect, 2200);
      };

      ws.onerror = () => {
        ws.close();
      };
    };

    connect();

    return () => {
      isDisposed = true;
      window.clearTimeout(reconnectTimer);
      window.clearInterval(heartbeatTimer);
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, [roomCode]);

  const sendCommand = useCallback((action: RemoteCommandAction, payload?: unknown) => {
    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) {
      setErrorMessage('Koneksi ke server sedang terputus. Mencoba menyambungkan ulang...');
      return false;
    }
    ws.send(JSON.stringify({ type: 'command', action, payload: payload ?? null }));
    return true;
  }, []);

  return {
    wsConnected,
    hostOnline,
    classroomState,
    errorMessage,
    clearError: () => setErrorMessage(null),
    sendCommand,
  };
}
