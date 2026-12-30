const paths = {
 gallery:"M3 4h18v16H3z M3 17l6-6 5 5 3-3 4 4 M15 8h2v2h-2z",
 mic:"M9 5a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0ZM5 11v1a7 7 0 0 0 14 0v-1M12 19v3",
 cam:"M3 5h11a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H3a1 1 0 0 1-1-1V6Z M16 10l6-4v12l-6-4",
 share:"M8 17H2V4h20v13h-6M12 21V9m-4 4 4-4 4 4",
 chat:"M21 13a7 7 0 0 1-7 7H4l1-4A9 9 0 1 1 21 13ZM8 11h8",
 people:"M2 20v-2a5 5 0 0 1 5-5h3a5 5 0 0 1 5 5v2M12 7a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0M16 4a3.5 3.5 0 0 1 0 7m1 3q5 0 5 6",
 settings:"M3 7h4m4 0h10M3 17h10m4 0h4M11 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0M17 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0",
 link:"M10 13a5 5 0 0 0 7 0l4-4a5 5 0 0 0-7-7l-2 2M14 11a5 5 0 0 0-7 0l-4 4a5 5 0 0 0 7 7l2-2",
 exit:"M3 15Q1 15 2 12Q12 3 22 12Q23 15 21 15h-3l-2-4H8l-2 4Z",
 close:"M5 5l14 14M5 19 19 5",
 full:"M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6",
 send:"M3 3l19 9-19 9 3-9ZM6 12h15",
 wave:"M2 10v4m4-8v12m4-16v20m4-14v8m4-11v14m4-9v4",
};
export default function Icon({name,off=false}:{name:keyof typeof paths;off?:boolean}){
 return (
<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" stroke="currentColor" fill="none" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
<path d={paths[name]} />
{off && <path d="M2 2l20 20" strokeWidth="2.5" />}
</svg>
 );
}
