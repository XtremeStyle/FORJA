import {CHALLENGES} from '../academy/challenges.js';
export const LIMIT=20;
export function validLeaderboard(data){
 if(!data||data.limit!==LIMIT||!Array.isArray(data.rows)||data.rows.length>LIMIT)return false;
 const handles=new Set();let previous=null;
 for(const [i,row] of data.rows.entries()){
  if(!row||typeof row.handle!=='string'||!row.handle.length||row.handle.length>24||handles.has(row.handle.toLowerCase())||!Number.isInteger(row.solved)||row.solved<1||row.solved>CHALLENGES.length||!Number.isInteger(row.totalSteps)||row.totalSteps<row.solved||row.totalSteps>64*row.solved)return false;
  if(previous&&(previous.solved<row.solved||(previous.solved===row.solved&&previous.totalSteps>row.totalSteps)))return false;
  const tie=previous&&previous.solved===row.solved&&previous.totalSteps===row.totalSteps;
  if(row.rank!==(tie?previous.rank:i+1))return false;
  handles.add(row.handle.toLowerCase());previous=row;
 }
 return true;
}
