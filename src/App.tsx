import { useEffect, useRef, useState } from "react";
import { FaceLandmarker, FilesetResolver } from "@mediapipe/tasks-vision";
import { ImagePlus, ScanFace, ShieldCheck, Trash2, History, UserRound } from "lucide-react";

const MODEL_URL = "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";
const WASM_PATH = `${import.meta.env.BASE_URL}mediapipe/wasm`;
type Tab = "scan" | "history" | "profile";
type RecordItem = { id: string; date: string; width: number; height: number; landmarks: number };

export default function App() {
  const [tab, setTab] = useState<Tab>("scan");
  const [photo, setPhoto] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<{ landmarks: number; width: number; height: number; eyeDistance: number } | null>(null);
  const [consent, setConsent] = useState(false);
  const [history, setHistory] = useState<RecordItem[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const urlRef = useRef<string | null>(null);
  const modelRef = useRef<FaceLandmarker | null>(null);
  const user = window.Telegram?.WebApp?.initDataUnsafe?.user;

  useEffect(() => () => {
    modelRef.current?.close();
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
  }, []);

  function choose(file?: File) {
    if (!file) return;
    setError(""); setResult(null);
    if (!file.type.startsWith("image/")) return setError("Выбери файл изображения.");
    if (!file.size || file.size > 12 * 1024 * 1024) return setError("Файл пустой или больше 12 МБ.");
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    const url = URL.createObjectURL(file);
    urlRef.current = url;
    setPhoto(url);
  }

  async function scan() {
    if (!photo || busy) return;
    setBusy(true); setError(""); setResult(null);
    let bitmap: ImageBitmap | null = null;
    try {
      if (!modelRef.current) {
        const vision = await FilesetResolver.forVisionTasks(WASM_PATH);
        modelRef.current = await FaceLandmarker.createFromOptions(vision, {
          baseOptions: { modelAssetPath: MODEL_URL, delegate: "CPU" },
          runningMode: "IMAGE",
          numFaces: 2
        });
      }
      const response = await fetch(photo);
      if (!response.ok) throw new Error("Не удалось прочитать выбранное фото.");
      bitmap = await createImageBitmap(await response.blob(), { imageOrientation: "from-image" });
      if (bitmap.width < 256 || bitmap.height < 256) throw new Error("Нужно фото не меньше 256 × 256 пикселей.");
      if (bitmap.width * bitmap.height > 40000000) throw new Error("Слишком большое разрешение изображения.");
      const faces = modelRef.current.detect(bitmap).faceLandmarks ?? [];
      if (!faces.length) throw new Error("Лицо не найдено. Загрузи чёткий портрет анфас.");
      if (faces.length > 1) throw new Error("Найдено несколько лиц. Оставь на фото только одного человека.");
      const points = faces[0];
      const width = Math.round((Math.max(...points.map(p => p.x)) - Math.min(...points.map(p => p.x))) * bitmap.width);
      const height = Math.round((Math.max(...points.map(p => p.y)) - Math.min(...points.map(p => p.y))) * bitmap.height);
      const a = points[33], b = points[263];
      const eyeDistance = Math.round(Math.hypot((a.x - b.x) * bitmap.width, (a.y - b.y) * bitmap.height));
      const measured = { landmarks: points.length, width, height, eyeDistance };
      setResult(measured);
      if (consent) setHistory(old => [{ id: String(Date.now()), date: new Date().toLocaleString("ru-RU"), width, height, landmarks: points.length }, ...old].slice(0, 20));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      bitmap?.close();
      setBusy(false);
    }
  }

  function clear() {
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    urlRef.current = null; setPhoto(null); setResult(null); setError("");
    if (inputRef.current) inputRef.current.value = "";
  }

  return <main className="shell">
    <header><div className="brand"><ScanFace size={21}/> CHAD<span>SCAN</span></div><small>FACIAL GEOMETRY LAB</small></header>
    {tab === "scan" && <>
      <section className="hero"><div className="eyebrow">FACIAL ANALYSIS SYSTEM / 01</div><h1>Face <em>scan.</em></h1><p>Анализ геометрических ориентиров лица. Обработка фотографии происходит локально в браузере.</p></section>
      <section className="panel">
        <div className="frame">{photo ? <img src={photo} alt="Предпросмотр выбранного фото"/> : <div className="empty"><ScanFace size={58}/><b>NO IMAGE INPUT</b><span>Загрузи портрет анфас при ровном освещении</span></div>}</div>
        <input ref={inputRef} type="file" accept="image/*" hidden onChange={e => choose(e.target.files?.[0])}/>
        <div className="actions"><button className="primary" disabled={busy} onClick={() => inputRef.current?.click()}><ImagePlus size={18}/>{photo ? "ЗАМЕНИТЬ ФОТО" : "ЗАГРУЗИТЬ ФОТО"}</button>{photo && <button className="secondary" disabled={busy} onClick={clear}><Trash2 size={18}/></button>}</div>
        <label className="consent"><input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)}/>Сохранить только параметры проверки в истории этого сеанса (фото не сохраняется).</label>
        <button className="run" disabled={!photo || busy} onClick={scan}><ScanFace size={19}/>{busy ? "АНАЛИЗИРУЮ..." : "ЗАПУСТИТЬ АНАЛИЗ"}<span>→</span></button>
        {error && <div className="notice error">{error}</div>}
        {result && <div className="result"><div className="result-title"><ShieldCheck size={19}/> FACE LANDMARKS DETECTED</div><div className="metrics"><div><small>LANDMARKS</small><b>{result.landmarks}</b></div><div><small>FACE WIDTH</small><b>{result.width}px</b></div><div><small>FACE HEIGHT</small><b>{result.height}px</b></div><div><small>EYE DISTANCE</small><b>{result.eyeDistance}px</b></div></div><p>Это ориентировочные геометрические измерения, не медицинская оценка и не рейтинг привлекательности.</p></div>}
      </section>
    </>}
    {tab === "history" && <section className="hero"><div className="eyebrow">LOCAL RECORDS / 02</div><h1>Scan <em>history.</em></h1><p>Записи хранятся только в памяти текущего сеанса. Фотографии не сохраняются.</p>{history.length ? history.map(item => <div className="record" key={item.id}><History size={18}/><div><b>{item.date}</b><small>{item.width} × {item.height}px · {item.landmarks} landmarks</small></div></div>) : <div className="notice">Пока нет сохранённых проверок. Включи согласие перед сканированием.</div>}</section>}
    {tab === "profile" && <section className="hero"><div className="eyebrow">USER SESSION / 03</div><h1>My <em>profile.</em></h1><div className="record"><UserRound size={22}/><div><b>{user?.first_name || "Гость"}</b><small>{user?.username ? "@" + user.username : "Telegram / browser session"}</small></div></div><div className="notice">В этой тестовой версии нет регистрации и серверного профиля. Данные фото не передаются на сервер.</div></section>}
    <nav className="bottom-nav"><button className={tab === "scan" ? "active" : ""} onClick={() => setTab("scan")}><ScanFace size={19}/><span>SCAN</span></button><button className={tab === "history" ? "active" : ""} onClick={() => setTab("history")}><History size={19}/><span>HISTORY</span></button><button className={tab === "profile" ? "active" : ""} onClick={() => setTab("profile")}><UserRound size={19}/><span>PROFILE</span></button></nav>
    <footer><span>CHADSCAN · TEST BUILD</span><span>PHOTO STAYS ON DEVICE</span></footer>
  </main>;
}