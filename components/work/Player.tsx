'use client'

import { useEffect, useRef, useState } from 'react'
import { Play, Pause, Maximize, Minimize, Volume2, VolumeX } from 'lucide-react'
import { type Lang, number, words } from './copy'
import s from './media.module.css'

function timer(v: number) {
  return Math.floor(v / 60) + ':' + number(Math.floor(v % 60))
}

export default function Player({lang,src,title,poster}: {lang: Lang; src: string; title:string; poster:string}) {
  const t = words[lang]
  const video = useRef<HTMLVideoElement>(null)
  const [ready,setReady] = useState(false)
  const [playing,play] = useState(false)
  const [muted,mute] = useState(false)
  const [failed,fail] = useState(false)
  const [duration,total] = useState(0)
  const [current,seek] = useState(0)
  const [full,expand] = useState(false)
  useEffect(() => {
    setReady(true)
    const onFullscreen = () => expand(!!document.fullscreenElement)
    const onVisibility = () => { if (document.hidden) video.current?.pause() }
    document.addEventListener('fullscreenchange', onFullscreen)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      document.removeEventListener('fullscreenchange', onFullscreen)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [])
  function toggle() {
    const el = video.current
    if (!el) return
    if (el.paused) void el.play().catch(error => {
      if (error.name !== 'AbortError') fail(true)
    })
    else el.pause()
  }
  function fullscreen() {
    const el = video.current as (HTMLVideoElement & {webkitEnterFullscreen?: () => void}) | null
    if (document.fullscreenElement) void document.exitFullscreen()
    else if (document.fullscreenEnabled) void el?.parentElement?.requestFullscreen().catch(() => {})
    else el?.webkitEnterFullscreen?.()
  }
  const action = playing ? t.pause : t.play
  return <div className={s.player}>
    <video ref={video} preload="none" src={src} poster={poster || undefined} controls={!ready} playsInline
      aria-label={title} onClick={toggle} onDurationChange={e => total(Number.isFinite(e.currentTarget.duration) ? e.currentTarget.duration : 0)}
      onTimeUpdate={e => seek(e.currentTarget.currentTime)} onPlay={() => play(true)} onPause={() => play(false)}
      onVolumeChange={e => mute(e.currentTarget.muted)} onError={() => fail(true)}/>
    {failed ?
      <p role="status">{t.videoError} · <a href={src} target="_blank" rel="noopener noreferrer">{t.source}</a></p> :
      ready && <>
        {!playing && <button className={s.start} aria-label={action} onClick={toggle}><Play fill="currentColor"/></button>}
        <div className={s.controls} dir="ltr">
          <button aria-label={action} onClick={toggle}>{playing ? <Pause/> : <Play/>}</button>
          <span>{timer(current)} / {timer(duration)}</span>
          <input type="range" aria-label={t.position} value={current} min={0} max={duration} step=".1"
            aria-valuetext={timer(current)} disabled={!duration}
            onChange={e => { if (video.current) video.current.currentTime = e.currentTarget.valueAsNumber }}/>
          <button aria-label={muted ? t.sound : t.mute} onClick={() => { if (video.current) video.current.muted = !muted }}>
            {muted ? <VolumeX/> : <Volume2/>}
          </button>
          <button aria-label={full ? t.exit : t.full} onClick={fullscreen}>{full ? <Minimize/> : <Maximize/>}</button>
        </div>
      </>}
  </div>
}

