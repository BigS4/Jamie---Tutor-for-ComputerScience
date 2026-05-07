import { DataStructureType } from './dataStructure';

export type TraceStep = {
  stepNumber:       number;
  callDepth:        number;
  functionCall:     string;
  currentNodeId:    string | null;
  currentNodeValue: string | null;   // human-readable value shown in the trace table
  action:           string;
  variables:        Record<string, string | number | null>;
  returnValue?:     number | null;
  highlightLines:   number[];
  /** Which data structure generated this step — used by TraceTable for column labels. */
  dsType?:          DataStructureType;
};
