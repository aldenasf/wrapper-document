'use client'

import Button from "@/externals/components/Button";
import InputPassword from "@/externals/components/inputs/InputPassword";
import InputText from "@/externals/components/inputs/InputText";
import Loading from "@/externals/components/Loading";
import { useFormManager } from "@/externals/utils/client";
import { api } from "@/externals/utils/fe";
import { ArrowRightIcon, WarningIcon } from "@phosphor-icons/react";
import Image from "next/image";
import { SubmitEvent, useEffect, useState } from "react";

export default function LoginPage() {
  const fm = useFormManager();
  const [entity, setEntity] = useState<any>(null);

  useEffect(() => {
    setEntity(window.__app?.entity || {});
  }, []);

  /**
   * Function handler
   */
  function onSubmitLogin(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    api({ url: '/api/login', method: 'POST', body: fm?.values ?? {} }).then(async (res) => {
      const { invalids } = await res.json();
      if (res.status == 200) {
        setTimeout(() => {
          let target = '/document';
          if (!target) target = location.href;
          else if (!target.startsWith('http')) target = `${location.origin}${target}`;
          location.href = target;
        }, 300);
      } else if (res.status == 422 && invalids) fm?.setInvalids((prev) => ({ ...prev, ...invalids }));
    });
  }

  /**
   * Render JSX
   */
  if (!entity) {
    return (
      <div className="bg-slate-100 min-h-screen flex items-center justify-center p-4">
        <Loading />
      </div>
    );
  }

  return (
    <div className="bg-slate-100 min-h-screen flex items-center justify-center p-4">
      <div className="card px-2 sm:px-8 py-6 bg-white border shadow w-full max-w-md">
        <div
          id="modal-login-warning"
          style={{ display: 'none' }}
          className="bg-red-100 text-red-500 rounded-md px-4 py-2 mb-4 text-xs font-medium tracking-wide items-center gap-2"
        >
          <WarningIcon weight="bold" className="text-base" />
          <span>Login terlebih dahulu untuk membuka fitur ini!</span>
        </div>
        <Image
          src={entity?.logo || '/public/main-logo.png'}
          alt='logo-app'
          width={150}
          height={150}
          style={{ height: 'auto', width: '3.5rem' }}
          className='mb-[1.25rem]'
        />
        <div className='mb-2'>
          <div className='text-xl'>Masuk ke akun pengguna</div>
          <div className='text-xs text-gray-700 mt-1'>Jaga username dan password anda tetap aman</div>
        </div>
        <form onSubmit={onSubmitLogin}>
          <InputText fm={fm} name='username' validation={{ required: true }} />
          <div className="flex items-end gap-2">
            <div className='grow'>
              <InputPassword fm={fm} name='password' validation={{ required: true }} />
            </div>
            <Button
              className={`aspect-square px-0 ${fm?.invalids?.password?.length ? 'mb-6' : ''}`}
              children={<ArrowRightIcon className='text-base' />}
              isLoading={fm.statusCode == 202}
            />
          </div>
        </form>
        <div className='mt-[3rem]'>
          <p className="text-center text-gray-500 text-xs">
            &copy;2026 All rights reserved.
          </p>
        </div>
      </div>
    </div>
  )
}
