"use client";
import "./product-preview.css";

import Image from 'next/image';
import type { CSSProperties } from 'react';
import { useState } from 'react';
import { LiveArtwork } from './live-artwork';
import { FittedPrintText } from './fitted-print-text';
import { supportsLiveDesign } from '@/lib/name-layout';
import type { CatalogColor, CatalogProduct } from '@/lib/catalog';
import type { CatalogDesign } from '@/lib/customization-catalog';
import { canPreviewDesign } from '@/lib/customization-catalog';
import { isDefinitiveHoodieMockup } from '@/lib/hoodie-mockups';
import { storefrontPhoto } from '@/lib/storefront-photo';
import { resolveSleeveFlag, sleevePlacement, type SleeveSelection } from '@/lib/sleeve-preview';

/** Only exact product/color/view assets; never substitute a different garment. */
type ProductPreviewOverlay = {
  frontType: 'coordinates' | 'logo' | 'name';
  frontText: string;
  backLines: string[];
  printColor: string;
  backName?: string;
  frontLogo?: string;
  live?: { year: string; names: string; highlight?: string };
};

type PreviewProps = {
  product: CatalogProduct; color: CatalogColor; side: 'front' | 'back';
  design?: CatalogDesign; summary: string; overlay: ProductPreviewOverlay; sleeve?: SleeveSelection; fullResolution?: boolean; onLoad: () => void;
  animateSideChange?: boolean; onAssetError: (src: string) => void;
};

function photoFor({ product, color, side }: Pick<PreviewProps, 'product' | 'color' | 'side'>) {
  const variant = product.colors.find(item => item.name === color.name && item.value === color.value);
  return side === 'front' ? variant?.frontImage : variant?.backImage;
}

/** Reuse the last decoded layer until its successor is ready, including during rapid swatch changes. */
export function ProductPreview(props: PreviewProps) {
  const [shown, setShown] = useState<PreviewProps | null>(null);
  const src = photoFor(props);
  const previous = shown && photoFor(shown);
  const pending = Boolean(props.animateSideChange && src && previous && src !== previous);
  if (!props.animateSideChange) return <PreviewLayer {...props} />;
  return <div style={{ position: 'relative', width: '100%', height: '100%' }} aria-busy={pending}>
    {pending && shown && <PreviewLayer key={previous} {...shown} overlay={props.overlay} sleeve={props.sleeve}
      retiring onLoad={() => {}} onAssetError={() => {}} />}
    <PreviewLayer key={src} {...props} pending={pending} onLoad={() => {
      setShown(props);
      props.onLoad();
    }} turned={pending && shown?.side !== props.side} />
  </div>;
}

function PreviewLayer({ product, color, side, design, summary, overlay, sleeve, fullResolution = false, onLoad, onAssetError,
  retiring, pending, turned }: PreviewProps & { retiring?: boolean; pending?: boolean; turned?: boolean }) {
  const src = photoFor({ product, color, side });
  const definitiveHoodie = product.slug === 'sudadera-gildan-18500' && isDefinitiveHoodieMockup(src, side);
  const [failed, setFailed] = useState('');
  const [failedPreview, setFailedPreview] = useState('');
  const previewPhoto = src && !fullResolution ? storefrontPhoto(src, side) : undefined;
  const [failedDesign, setFailedDesign] = useState('');
  const [failedFlag, setFailedFlag] = useState('');
  const flag = sleeve && resolveSleeveFlag(sleeve);
  const placement = sleevePlacement(product.slug, src, side);
  const showFlag = flag && placement && src && failed !== src && failedFlag !== flag.file;
  const visibleDesign = design?.active && Boolean(design.file) && canPreviewDesign(design) && design.view === side && design.products.includes(product.slug) && design.file !== failedDesign;
  const live = Boolean(overlay.live && design && supportsLiveDesign(design.id, design.file));
  const backName = (overlay.backName?.trim() || 'NOMBRE').slice(0, 18).toUpperCase();
  const printStyle = { '--preview-print': overlay.printColor } as CSSProperties;
  return <div className="product-preview-frame" data-calibrated={Boolean(placement)} data-hoodie-mockup={definitiveHoodie || undefined}
    aria-hidden={retiring || undefined} style={{ ...printStyle,
      ...(retiring ? { position: 'absolute', inset: 0 } : {}),
      ...(pending ? { opacity: 0 } : {}),
    }}>
    {src && failed !== src ? <>
      <picture key={src} className="product-preview-photo">
        <Image unoptimized src={previewPhoto && previewPhoto !== failedPreview ? previewPhoto : src}
          fetchPriority={fullResolution ? "auto" : "high"}
          alt={`${product.model} · ${color.name} · ${side === 'front' ? 'Delante' : 'Espalda'}`}
          width={definitiveHoodie ? 1139 : 2000} height={definitiveHoodie ? 1381 : 2000} loading="eager" onLoad={(event) => {
            const frame = event.currentTarget.closest('.product-preview-frame');
            if (!frame?.isConnected) return;
            if (pending && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
              frame.animate?.(turned
                ? [{ rotate: 'y -24deg', opacity: .8 }, { rotate: 'y 0deg', opacity: 1 }]
                : [{ opacity: .7 }, { opacity: 1 }],
              { duration: turned ? 360 : 280, easing: 'ease-out' });
            }
            onLoad();
          }}
          onError={() => {
            if (previewPhoto && previewPhoto !== src && failedPreview !== previewPhoto) {
              setFailedPreview(previewPhoto);
              return;
            }
            setFailed(src);
            onAssetError(src);
            onLoad();
          }} />
      </picture>
      {visibleDesign && <div className="product-preview-artwork" style={{ position: 'absolute', left: `${design.position.x}%`, top: `${design.position.y}%`, width: `${design.size.width}%`, height: `${design.size.height}%` }}>
        {!live && design.preview?.nameField && <svg className="product-preview-back-name" viewBox="0 0 180 42" role="img" aria-label={`Nombre sobre el diseño: ${backName}`}><FittedPrintText text={backName} x={90} y={21} fontSize={33} maxWidth={176} fill={overlay.printColor} /></svg>}
        {live && overlay.live ? <LiveArtwork style={design.id} name={overlay.backName || ''} year={overlay.live.year} names={overlay.live.names} highlight={overlay.live.highlight} color={overlay.printColor} /> : <DesignArtwork src={design.file} label={`${design.name} · diseño de referencia`} color={design.preview?.recolorable ? overlay.printColor : undefined} onError={() => { setFailedDesign(design.file); onAssetError(design.file); }} />}
      </div>}
      {side === 'front' && overlay.frontType === 'logo' && overlay.frontLogo && <div className="product-preview-front-logo"><Image unoptimized src={overlay.frontLogo} alt="Tu logo en el pecho · vista orientativa" width={200} height={200} style={{ width: '100%', height: '100%', objectFit: 'contain' }} /></div>}
      {side === 'front' && !visibleDesign && overlay.frontType !== 'logo' && overlay.frontText && (
        <svg className={`product-preview-print-mark front ${overlay.frontType}`}
          viewBox={overlay.frontType === 'coordinates' ? '0 0 300 32' : '0 0 220 32'} aria-hidden="true">
          <FittedPrintText text={overlay.frontText.toLocaleUpperCase('es')} y={16}
            x={overlay.frontType === 'coordinates' ? 150 : 110}
            fontSize={overlay.frontType === 'coordinates' ? 18 : 23}
            maxWidth={overlay.frontType === 'coordinates' ? 298 : 218} fill={overlay.printColor} />
        </svg>
      )}
      {showFlag && <span className={`product-preview-sleeve ${sleeve?.technique}`} style={{ left: `${placement.x}%`, top: `${placement.y}%`, width: `${placement.width}%`, transform: `translate(-50%, -50%) rotate(${placement.rotation}deg)` }}>
        <Image unoptimized src={flag.file} alt={`Bandera de ${flag.name} en manga · ${sleeve?.technique === 'embroidery' ? 'bordada' : 'estampada'} · posición orientativa`} width={90} height={60} onError={() => { setFailedFlag(flag.file); onAssetError(flag.file); }} />
      </span>}
      <span className="product-preview-orientation">Vista orientativa</span>
    </> : <div className="product-preview-empty" role="status"><strong>{product.model}</strong><span>{color.name} · {side === 'front' ? 'Delante' : 'Espalda'}</span><p>Imagen de esta variante pendiente.</p></div>}
    <span className="sr-only">{summary}</span>
    {sleeve && sleeve.type !== 'none' && !showFlag && <span className="sr-only" role="status">Manga: {sleeve.detail || (sleeve.type === 'custom' ? 'logo propio' : 'bandera')} · montaje pendiente.</span>}
  </div>;
}


/** Only approved editable designs share the live renderer. Managed
 * replacement files and fixed illustrations keep their original assets. */
export function DesignThumbnail({ design, enlarged = false, printColor, live }: {
  design: CatalogDesign; enlarged?: boolean; printColor?: string;
  live?: { name: string; year: string; names: string };
}) {
  const [failed, setFailed] = useState("");
  const src = enlarged ? design.file : design.thumbnail || design.file;
  const editable = supportsLiveDesign(design.id, design.file);
  const color = design.preview?.recolorable ? printColor : undefined;
  if (!editable && failed === src) return <span className="design-thumbnail-missing">Imagen pendiente</span>;
  return (
    <span className="design-thumbnail" data-design={design.id} data-tinted={Boolean(color)}
      style={{ background: color === "#17191d" ? "#f4f0e7" : color || editable ? "#0b1830" : undefined }}>
      {editable
        ? <LiveArtwork style={design.id} name={live?.name || ""} year={live?.year ?? "2027"} names={live?.names || ""} color={color || "#fff"} />
        : <DesignArtwork src={src} label={design.name} color={color} onError={() => setFailed(src)} />}
    </span>
  );
}

/** Reuse the supplied alpha channel; original files and their transparency stay intact. */
function DesignArtwork({ src, label, color, onError }: { src: string; label: string; color?: string; onError: () => void }) {
  return <span className="design-artwork" role="img" aria-label={label}>
    {color && <span className="design-artwork-tint" aria-hidden="true" style={{ backgroundColor: color, maskImage: `url("${src}")`, WebkitMaskImage: `url("${src}")` }} />}
    <Image className={color ? 'design-artwork-source tinted' : 'design-artwork-source'} unoptimized src={src} alt="" aria-hidden="true" width={1000} height={1000} loading="lazy" onError={onError} />
  </span>;
}
