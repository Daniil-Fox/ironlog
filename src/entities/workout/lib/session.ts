import { uid } from "@/shared/lib/id";
import type { Tpl } from "@/entities/program";
import type { Ex, SetRow } from "../model/types";

export const mkSet = (): SetRow => ({ id: uid(), kg: "", reps: "", done: false });
export const mkEx = (x: Tpl, n = 3): Ex => ({ ...x, id: uid(), sets: Array.from({ length: x.ns ?? n }, mkSet) });
