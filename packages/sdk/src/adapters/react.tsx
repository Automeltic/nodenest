import React, { useEffect, useRef, useState } from 'react';
import { loadComponent, getComponent, enableHotReload } from '@nodenest/runtime';

interface NodeNestComponentProps {
  owner: string;
  name: string;
  version?: string;
  props?: Record<string, unknown>;
  hotReload?: boolean;
  fallback?: React.ReactNode;
  onLoad?: () => void;
  onError?: (error: Error) => void;
}

export function NodeNestComponent({
  owner,
  name,
  version,
  props = {},
  hotReload = false,
  fallback = null,
  onLoad,
  onError,
}: NodeNestComponentProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    let stopHotReload: (() => void) | null = null;

    async function mount() {
      try {
        setLoading(true);
        setError(null);

        const component = await loadComponent({
          owner,
          name,
          version,
          mount: containerRef.current!,
          props,
          onLoad: () => {
            setLoading(false);
            onLoad?.();
          },
          onError: (err) => {
            setError(err);
            setLoading(false);
            onError?.(err);
          },
        });

        if (hotReload) {
          stopHotReload = enableHotReload(owner, name);
        }
      } catch (err) {
        setError(err as Error);
        setLoading(false);
        onError?.(err as Error);
      }
    }

    mount();

    return () => {
      if (stopHotReload) stopHotReload();
      if (containerRef.current) {
        containerRef.current.innerHTML = '';
      }
    };
  }, [owner, name, version, JSON.stringify(props)]);

  if (error) {
    return React.createElement('div', {
      style: { padding: '16px', color: 'red', border: '1px solid red', borderRadius: '4px' },
      'data-nodenest-error': true,
    }, `Error loading ${owner}/${name}: ${error.message}`);
  }

  return React.createElement('div', {
    ref: containerRef,
    'data-nodenest-component': `${owner}/${name}`,
    style: { minHeight: loading ? '40px' : undefined },
  }, loading ? fallback : null);
}

export function useNodeNestComponent(owner: string, name: string, version?: string) {
  const [component, setComponent] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    async function load() {
      try {
        setLoading(true);
        const loaded = await loadComponent({ owner, name, version });
        setComponent(loaded);
        setLoading(false);
      } catch (err) {
        setError(err as Error);
        setLoading(false);
      }
    }
    load();
  }, [owner, name, version]);

  return { component, loading, error };
}
