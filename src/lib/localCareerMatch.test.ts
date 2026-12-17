import { describe, expect, it } from 'vitest';
import { compareLocalExperience } from './localCareerMatch';
const synthetic=[{id:'1',role:'Example',company:'Example',start_month:null,end_month:null,notes:'AWS',bullets:['Built tests in C++ and SQL.','Deployed with Python.']}];
describe('local evidence comparison',()=>{
  it('returns reviewed bullet evidence only, without treating notes or substring matches as experience',()=>{
    const result=compareLocalExperience('C++ and SQL\nAWS\nC#\nPython',synthetic);
    expect(result.hits).toBe(2);
    expect(result.total).toBe(4);
    expect(result.items[0].evidence).toBe('Built tests in C++ and SQL.');
    expect(result.items.slice(1,3).map((row)=>row.evidence)).toEqual([null,null]);
  });
  it('requires real input and reviewed experience',()=>{
    expect(()=>compareLocalExperience('',synthetic)).toThrow();
    expect(()=>compareLocalExperience('Python',[])).toThrow();
  });
});