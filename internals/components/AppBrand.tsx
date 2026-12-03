'use client'

import Link from "next/link";
import { useSyncExternalStore } from "react";

const emptySubscribe = () => () => {};

function getClientEntity() {
  return window.__app?.entity ?? null;
}

function getServerEntity() {
  return null;
}

export default function AppBrand({ entity }: { entity?: any }) {
  const clientEntity = useSyncExternalStore(
    emptySubscribe,
    getClientEntity,
    getServerEntity,
  );

  const data = entity || clientEntity;

  return (
    <Link href={`/`} className="inline-flex items-center">
      <img
        src={data?.logo || "/public/main-logo.png"}
        className="w-[2.25rem] ml-0.5 mr-1.5"
        alt="Logo App"
      />
      <div className="text-nowrap">
        <div className="font-bold text-sm">{data?.name || 'Flourish'}</div>
        <div className="text-3xs font-medium text-secondary leading-3">{data?.tagline || 'Sekolah Digital'}</div>
      </div>
    </Link>
  );
}


