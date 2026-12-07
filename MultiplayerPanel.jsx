import React, { useEffect, useRef, useState } from 'react';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
const supabase = supabaseUrl && supabaseAnonKey ? createClient(supabaseUrl, supabaseAnonKey) : null;

export function MultiplayerPanel({ isOpen = true, onClose, getLocalState, getSceneState, onSceneState, gameActive, onPlayerState, onPresence }) {
  const [name,setName]=useState(()=>localStorage.getItem('tex3d-player-name')||'Player');
  const [code,setCode]=useState('');
  const [room,setRoom]=useState(null);
  const [players,setPlayers]=useState([]);
  const [status,setStatus]=useState('');
  const [chatMessages,setChatMessages]=useState([]);
  const [chatDraft,setChatDraft]=useState('');
  const [busy,setBusy]=useState(false);
  const channelRef=useRef(null);
  const playerIdRef=useRef(null);
  const roomRef=useRef(null);
  const localStateRef=useRef(getLocalState);
  const getSceneStateRef=useRef(getSceneState);
  const onSceneStateRef=useRef(onSceneState);
  const lastSceneRef=useRef('');
  localStateRef.current=getLocalState;
  getSceneStateRef.current=getSceneState;
  onSceneStateRef.current=onSceneState;

  useEffect(()=>{
    if(!room||!supabase)return;
    const channel=supabase.channel('tex3d-room-'+room.room_id,{config:{presence:{key:room.player_id},broadcast:{self:false}}});
    channelRef.current=channel;
    const refresh=()=>{const state=channel.presenceState();const list=Object.values(state).flat().map(p=>({id:p.player_id,name:p.name||'Player'}));setPlayers(list);onPresence?.(list);};
    channel.on('presence',{event:'sync'},refresh);
    channel.on('broadcast',{event:'scene-request'},({payload})=>{
      if(payload?.player_id===room.player_id)return;
      const state=getSceneStateRef.current?.();
      if(state)channel.send({type:'broadcast',event:'scene-state',payload:{player_id:room.player_id,state}});
    });
    channel.on('broadcast',{event:'scene-state'},({payload})=>{
      if(payload?.player_id===room.player_id||!payload?.state)return;
      const serialized=JSON.stringify(payload.state);
      lastSceneRef.current=serialized;
      onSceneStateRef.current?.(payload.state);
    });
    channel.on('broadcast',{event:'chat-message'},({payload})=>{if(!payload?.message||payload.player_id===room.player_id)return;setChatMessages(current=>[...current,{id:payload.id||crypto.randomUUID(),player_id:payload.player_id,name:payload.name||'Player',message:String(payload.message).slice(0,240),sent_at:payload.sent_at||new Date().toISOString()}].slice(-60));});
    channel.on('broadcast',{event:'player-state'},({payload})=>{
      if(payload?.player_id===room.player_id)return;
      onPlayerState?.(payload);
      setPlayers(current=>current.map(p=>p.id===payload.player_id?{...p,...payload}:p));
    });
    channel.subscribe(async s=>{
      if(s==='SUBSCRIBED'){
        await channel.track({player_id:room.player_id,name:room.player_name||name,online_at:new Date().toISOString()});
        const initialState=getSceneStateRef.current?.();
        lastSceneRef.current=initialState?JSON.stringify(initialState):'';
        await channel.send({type:'broadcast',event:'scene-request',payload:{player_id:room.player_id}});
        setStatus('Connected');
      } else if(s==='CHANNEL_ERROR'||s==='TIMED_OUT') setStatus('Connection lost. Reconnecting…');
    });
    const timer=setInterval(()=>{
      if(channelRef.current!==channel)return;
      const playerState=localStateRef.current?.();
      if(playerState)channel.send({type:'broadcast',event:'player-state',payload:{player_id:room.player_id,name:room.player_name||name,...playerState}});
      const sceneState=getSceneStateRef.current?.();
      if(sceneState){
        const serialized=JSON.stringify(sceneState);
        if(serialized!==lastSceneRef.current){
          lastSceneRef.current=serialized;
          channel.send({type:'broadcast',event:'scene-state',payload:{player_id:room.player_id,state:sceneState}});
        }
      }
    },300);
    return()=>{clearInterval(timer);supabase.removeChannel(channel);channelRef.current=null;};
  },[room?.room_id,gameActive]);

  async function createRoom(){
    if(!supabase){setStatus('Add Supabase URL and anon key to enable online rooms.');return;}
    setBusy(true);setStatus('');
    try{const {data,error}=await supabase.rpc('create_tex_room',{p_player_name:name.trim()||'Player'});if(error)throw error;const row=Array.isArray(data)?data[0]:data;setRoom({...row,player_name:name.trim()||'Player'});setCode(row.room_code);localStorage.setItem('tex3d-player-name',name.trim()||'Player');}
    catch(e){setStatus(e.message||'Could not create room.');}finally{setBusy(false);}
  }
  async function joinRoom(){
    if(!supabase){setStatus('Add Supabase URL and anon key to enable online rooms.');return;}
    if(!/^\d{6}$/.test(code)){setStatus('Enter a 6-digit room code.');return;}
    setBusy(true);setStatus('');
    try{const {data,error}=await supabase.rpc('join_tex_room',{p_room_code:code,p_player_name:name.trim()||'Player'});if(error)throw error;const row=Array.isArray(data)?data[0]:data;setRoom({...row,player_name:name.trim()||'Player'});localStorage.setItem('tex3d-player-name',name.trim()||'Player');}
    catch(e){setStatus(e.message||'Could not join room.');}finally{setBusy(false);}
  }
  function sendChat(e){e?.preventDefault?.();const message=chatDraft.trim().slice(0,240);if(!message||!room||!channelRef.current)return;const payload={id:crypto.randomUUID(),player_id:room.player_id,name:room.player_name||name,message,sent_at:new Date().toISOString()};setChatMessages(current=>[...current,payload].slice(-60));channelRef.current.send({type:'broadcast',event:'chat-message',payload});setChatDraft('');}
  function closePanel(){onClose?.();}
  async function leaveRoom(){
    if(!room)return;
    const old=room;setRoom(null);setPlayers([]);setChatMessages([]);
    const {error}=await supabase.rpc('leave_tex_room',{p_room_id:old.room_id,p_player_id:old.player_id});
    if(error)setStatus(error.message);else setStatus('You left the room.');
  }

  return <>
  {isOpen&&<div className="mp-backdrop" role="dialog" aria-modal="true" aria-label="Online multiplayer">
    <section className="mp-panel">
      <header className="mp-head"><div><b>🌐 ONLINE MULTIPLAYER</b><small>UP TO 3 PLAYERS · SUPABASE REALTIME</small></div><button onClick={closePanel} aria-label="Close">×</button></header>
      {!supabase&&<div className="mp-warning">Supabase setup is not finished yet. Add <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> in GitHub repository settings before rooms can connect.</div>}
      {!room?<div className="mp-content">
        <label>PLAYER NAME<input maxLength="20" value={name} onChange={e=>setName(e.target.value)} placeholder="Your player name"/></label>
        <button className="mp-primary" disabled={busy} onClick={createRoom}>＋ CREATE ROOM</button>
        <div className="mp-or">OR JOIN AN EXISTING ROOM</div>
        <label>6-DIGIT ROOM CODE<input inputMode="numeric" maxLength="6" value={code} onChange={e=>setCode(e.target.value.replace(/\D/g,''))} placeholder="123456"/></label>
        <button className="mp-secondary" disabled={busy} onClick={joinRoom}>JOIN ROOM</button>
      </div>:<div className="mp-content">
        <div className="mp-code-label">SHARE THIS ROOM CODE</div><div className="mp-code">{room.room_code}</div>
        <div className="mp-status"><i/> {status||'Connecting…'}</div>
        <div className="mp-player-head">PLAYERS ({players.length||1}/3)</div>
        {(players.length?players:[{id:room.player_id,name:room.player_name}]).map((p,i)=><div className="mp-player" key={p.id}><span className="mp-avatar">{i+1}</span><b>{p.name}</b><small>{p.id===room.player_id?'YOU':'ONLINE'}</small></div>)}
        <p className="mp-hint">Press Play in Game Engine to share your character's live movement.</p>
        <button className="mp-secondary" onClick={leaveRoom}>LEAVE ROOM</button>
      </div>}
      {status&&!room&&<div className="mp-error">{status}</div>}
    </section>
  </div>}
  {room&&<section className="mp-chatbar" aria-label="Room chat"><header><b>ROOM CHAT</b><small>{players.length||1}/3 ONLINE</small></header><div className="mp-chat-messages">{chatMessages.length?chatMessages.map(m=><div className={'mp-chat-message '+(m.player_id===room.player_id?'mine':'')} key={m.id}><b>{m.name}</b><span>{m.message}</span></div>):<p>Room chat ready. Say hello!</p>}</div><form onSubmit={sendChat}><input value={chatDraft} onChange={e=>setChatDraft(e.target.value)} maxLength={240} placeholder="Message your room…" aria-label="Chat message"/><button type="submit" disabled={!chatDraft.trim()}>SEND</button></form></section>}
  </>;
}
