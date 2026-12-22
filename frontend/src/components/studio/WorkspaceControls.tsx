import type {ReactNode} from 'react';

export function PageHeading({title,description,children}:{title:string;description:string;children?:ReactNode}){
  return <header className="flex flex-wrap items-center justify-between gap-4">
    <div><h1 className="text-3xl leading-tight sm:text-4xl">{title}</h1>
      <p className="mt-1 max-w-2xl text-base text-[#685b67]">{description}</p>
    </div>
    {children}
  </header>;
}

export function Sections({label,options,value,onChange}:{
  label:string;options:string[];value:string;onChange:(value:string)=>void;
}){
  return <div role="group" aria-label={label} className="flex flex-wrap gap-1 rounded-xl border border-sand-beige bg-white p-1.5">
    {options.map(option=><button type="button" key={option} aria-pressed={option===value}
      onClick={()=>onChange(option)}
      className={'min-h-10 rounded-lg px-4 py-2 text-base '+(option===value?'bg-coffee-brown text-white':'text-[#534353] hover:bg-[#f6f1f5]')}>
      {option}
    </button>)}
  </div>;
}
