// node_modules/@gba-kit/arm-emulator/dist/multiply-carry.js
function runsAllCycles(multiplier, signed) {
  for (let shift = 8; shift < 32; shift += 8) {
    const rest = multiplier >> shift;
    if (rest === 0 || signed && rest === -1) {
      return false;
    }
  }
  return true;
}
function lowBitsSigned(value, shift) {
  return value << shift >> shift;
}
function carryFromLowWord(multiplicand, multiplier, accumulator) {
  const m = multiplicand | 1;
  let booth = lowBitsSigned(multiplier, 31);
  let carry = Math.imul(m, booth);
  let sum = carry + accumulator | 0;
  let partial = accumulator | 0;
  let shift = 29;
  do {
    for (let i = 0; i < 4; i++, shift -= 2) {
      const nextBooth = lowBitsSigned(multiplier, shift);
      const addend = Math.imul(m, nextBooth - booth | 0);
      booth = nextBooth;
      partial ^= carry ^ addend;
      sum = sum + addend | 0;
      carry = sum - partial | 0;
    }
  } while (booth !== (multiplier | 0));
  return carry >>> 31 === 1;
}
function carryFromHighWord(multiplicand, multiplier, accumulatorHigh, signed) {
  let m = signed ? multiplicand >> 6 : multiplicand >>> 6;
  const r = signed ? multiplier >> 26 : multiplier >>> 26;
  m |= 1;
  const carry = ~accumulatorHigh & 536870912;
  let partial = accumulatorHigh - 134217728 | 0;
  const booth0 = lowBitsSigned(r, 27);
  const booth1 = lowBitsSigned(r, 29);
  const booth2 = lowBitsSigned(r, 31);
  let addend = Math.imul(m, booth1 - booth2 | 0);
  partial = partial - (addend & 268435456) | 0;
  addend = Math.imul(m, booth0 - booth1 | 0);
  partial = partial - (addend & 1073741824) | 0;
  let sum = partial + (addend & 536870912) | 0;
  partial = partial - carry | 0;
  addend = Math.imul(m, r - booth0 | 0);
  sum = sum + (addend & 1073741824) | 0;
  return (sum ^ partial) >>> 31 === 1;
}
function multiplyCarry(multiplicand, multiplier, accumulator) {
  if (runsAllCycles(multiplier, true)) {
    return multiplier >>> 30 === 2;
  }
  return carryFromLowWord(multiplicand, multiplier, accumulator);
}
function multiplyLongCarry(multiplicand, multiplier, accumulatorLow, accumulatorHigh, signed) {
  if (runsAllCycles(multiplier, signed)) {
    return carryFromHighWord(multiplicand, multiplier, accumulatorHigh, signed);
  }
  return carryFromLowWord(multiplicand, multiplier, accumulatorLow);
}

// node_modules/@gba-kit/arm-emulator/dist/types.js
var SP = 13;
var LR = 14;
var PC = 15;
var SENTINEL_ADDR = 3735928558;

// node_modules/@gba-kit/arm-emulator/dist/utils.js
function bits(value, hi, lo) {
  return value >>> lo & (1 << hi - lo + 1) - 1;
}
function bit(value, pos) {
  return value >>> pos & 1;
}
function signExtend(value, bitWidth) {
  const shift = 32 - bitWidth;
  return value << shift >> shift;
}
function isNegative(value) {
  return (value & 2147483648) !== 0;
}
function addWithFlags(a, b, carryIn = 0) {
  const ua = a >>> 0;
  const ub = b >>> 0;
  const result = ua + ub + carryIn | 0;
  const uresult = result >>> 0;
  const fullSum = ua + ub + carryIn;
  const c = fullSum > 4294967295;
  const v = ((a ^ result) & (b ^ result) & 2147483648) !== 0;
  return {
    value: result,
    n: (uresult & 2147483648) !== 0,
    z: uresult === 0,
    c,
    v
  };
}
function subWithFlags(a, b, carryIn = 1) {
  const notB = ~b;
  return addWithFlags(a, notB, carryIn);
}
function lsl(value, amount, oldCarry) {
  if (amount === 0) {
    return [value, oldCarry];
  }
  if (amount >= 32) {
    return [0, amount === 32 ? (value & 1) !== 0 : false];
  }
  const carry = (value >>> 32 - amount & 1) !== 0;
  return [value << amount | 0, carry];
}
function lsr(value, amount, oldCarry, immZeroMeans32 = false) {
  if (amount === 0) {
    if (immZeroMeans32) {
      return [0, isNegative(value)];
    }
    return [value, oldCarry];
  }
  if (amount >= 32) {
    return [0, amount === 32 ? isNegative(value) : false];
  }
  const carry = (value >>> amount - 1 & 1) !== 0;
  return [value >>> amount, carry];
}
function asr(value, amount, oldCarry, immZeroMeans32 = false) {
  if (amount === 0) {
    if (immZeroMeans32) {
      const carry2 = isNegative(value);
      return [carry2 ? 4294967295 : 0, carry2];
    }
    return [value, oldCarry];
  }
  if (amount >= 32) {
    const carry2 = isNegative(value);
    return [carry2 ? 4294967295 : 0, carry2];
  }
  const carry = (value >> amount - 1 & 1) !== 0;
  return [value >> amount, carry];
}
function ror(value, amount, oldCarry) {
  if (amount === 0) {
    return [value, oldCarry];
  }
  const effectiveAmount = amount & 31;
  if (effectiveAmount === 0) {
    return [value, isNegative(value)];
  }
  const result = value >>> effectiveAmount | value << 32 - effectiveAmount | 0;
  const carry = (result >>> 31 & 1) !== 0;
  return [result, carry];
}

// node_modules/@gba-kit/arm-emulator/dist/arm-cpu.js
var CPSR_N = 31;
var CPSR_Z = 30;
var CPSR_C = 29;
var CPSR_V = 28;
var CPSR_I = 7;
var CPSR_F = 6;
var CPSR_T = 5;
var CPSR_MODE_MASK = 31;
var PSR_FLAGS_MASK = 4026531840;
var PSR_CONTROL_MASK = 255;
var MODE_USR = 16;
var MODE_FIQ = 17;
var MODE_IRQ = 18;
var MODE_SVC = 19;
var MODE_ABT = 23;
var MODE_UND = 27;
var MODE_SYS = 31;
var SP_LR_BANK_INDEX = {
  [MODE_USR]: 0,
  [MODE_SYS]: 0,
  [MODE_FIQ]: 1,
  [MODE_IRQ]: 2,
  [MODE_SVC]: 3,
  [MODE_ABT]: 4,
  [MODE_UND]: 5
};
var SPSR_BANK_INDEX = {
  [MODE_FIQ]: 0,
  [MODE_IRQ]: 1,
  [MODE_SVC]: 2,
  [MODE_ABT]: 3,
  [MODE_UND]: 4
};
var STUB_BASE = 149946368;
var PIPELINE_EMPTY = 4294967295;
function isSentinel(address) {
  return (address & ~3) >>> 0 === (SENTINEL_ADDR & ~3) >>> 0;
}
function isValidMode(mode) {
  return mode === MODE_USR || mode === MODE_FIQ || mode === MODE_IRQ || mode === MODE_SVC || mode === MODE_ABT || mode === MODE_UND || mode === MODE_SYS;
}
function checkCondition(cond, n, z, c, v) {
  switch (cond) {
    case 0:
      return z;
    // EQ
    case 1:
      return !z;
    // NE
    case 2:
      return c;
    // CS/HS
    case 3:
      return !c;
    // CC/LO
    case 4:
      return n;
    // MI
    case 5:
      return !n;
    // PL
    case 6:
      return v;
    // VS
    case 7:
      return !v;
    // VC
    case 8:
      return c && !z;
    // HI
    case 9:
      return !c || z;
    // LS
    case 10:
      return n === v;
    // GE
    case 11:
      return n !== v;
    // LT
    case 12:
      return !z && n === v;
    // GT
    case 13:
      return z || n !== v;
    // LE
    case 14:
      return true;
    // AL
    default:
      return false;
  }
}
function multiplierCycles(multiplier, signed) {
  const m = multiplier | 0;
  if (signed) {
    if (m >> 8 === 0 || m >> 8 === -1) {
      return 1;
    }
    if (m >> 16 === 0 || m >> 16 === -1) {
      return 2;
    }
    return m >> 24 === 0 || m >> 24 === -1 ? 3 : 4;
  }
  if (m >>> 8 === 0) {
    return 1;
  }
  if (m >>> 16 === 0) {
    return 2;
  }
  return m >>> 24 === 0 ? 3 : 4;
}
var ArmCpu = class {
  /** General-purpose registers r0-r15 (current view, mode-dependent) */
  registers = new Uint32Array(16);
  /**
   * Current Program Status Register (full 32-bit).
   *
   * Bit layout:
   * - 31: N (Negative)
   * - 30: Z (Zero)
   * - 29: C (Carry)
   * - 28: V (Overflow)
   * - 7: I (IRQ disable)
   * - 6: F (FIQ disable)
   * - 5: T (Thumb state: 0=ARM, 1=Thumb)
   * - 4-0: Mode (0x10=USR, 0x11=FIQ, 0x12=IRQ, 0x13=SVC, 0x17=ABT, 0x1B=UND, 0x1F=SYS)
   */
  cpsr = MODE_SYS | 1 << CPSR_I | 1 << CPSR_F;
  /** Memory bus */
  memory;
  // ─── Banked Registers ────────────────────────────────────────────
  /**
   * Banked SP and LR for each mode.
   * Index: 0=USR/SYS, 1=FIQ, 2=IRQ, 3=SVC, 4=ABT, 5=UND
   */
  #bankedSP = new Uint32Array(6);
  #bankedLR = new Uint32Array(6);
  /**
   * FIQ banked r8-r12 (5 registers). Only FIQ has these extra banked regs.
   */
  #fiqBankedR8to12 = new Uint32Array(5);
  /**
   * USR/SYS r8-r12 saved when switching to FIQ mode.
   */
  #usrBankedR8to12 = new Uint32Array(5);
  /**
   * SPSR for each privileged mode.
   * Index: 0=FIQ, 1=IRQ, 2=SVC, 3=ABT, 4=UND
   */
  #spsr = new Uint32Array(5);
  // ─── Execution State ─────────────────────────────────────────────
  /** Whether the CPU has halted (function returned to sentinel) */
  #halted = false;
  /** Whether the last `step()` ran nothing because a debug hook refused the instruction. */
  #refused = false;
  /** Map of stub addresses to symbol names */
  #stubs = /* @__PURE__ */ new Map();
  /** Next available stub address */
  #nextStub = STUB_BASE;
  /** Recorded external calls */
  #externalCalls = [];
  /** Optional debug hooks */
  #hooks;
  /**
   * Execution watchpoints by instruction address. Composable and independent of
   * {@link setDebugHooks}, which is a single slot one owner replaces wholesale — an
   * analysis tool must be able to watch a PC without evicting a debugger's hooks.
   */
  #execWatch = /* @__PURE__ */ new Map();
  /** Fast path: skip the lookup entirely on the common no-watchpoint case. */
  #execWatchActive = false;
  /** Platform-specific SWI handler */
  #swiHandler;
  // ─── Prefetch Pipeline ───────────────────────────────────────────
  /**
   * The ARM7TDMI fetches two instructions ahead of the one it executes. While the instruction at
   * $ executes, the one at $+width sits decoded and the one at $+2*width is fetched in its first
   * cycle, before any of its own data accesses — so after a store to either address the CPU still
   * runs the opcodes it holds, and the stored ones run once a branch refills the pipeline (GBATEK
   * "ARM CPU Overview"; mGBA `cpu->prefetch[0..1]`).
   *
   * `#pipelineAddress` is the address of `#decodedOpcode`, the next instruction to execute. A step
   * whose PC or state differs from `#pipelineAddress` and `#pipelineThumb` refills the pipeline,
   * which covers a PC set from outside (a host, the debugger).
   */
  #pipelineAddress = PIPELINE_EMPTY;
  #pipelineThumb = false;
  #decodedOpcode = 0;
  #fetchedOpcode = 0;
  /**
   * Cycles the instruction in progress has used so far: its data accesses, its internal cycles, any
   * refill a branch makes and the opcode fetch that ends it, each priced by the bus as it happens
   * (GBATEK "ARM CPU Instruction Cycle Times"; NanoBoyAdvance arm7tdmi.hh and handlers/).
   */
  #cycles = 0;
  /**
   * Whether the fetch that ends the instruction in progress is an S access. A data access or an
   * internal cycle since the last fetch makes it N; a refill makes it S again (NanoBoyAdvance
   * `pipe.access`).
   */
  #nextFetchSequential = true;
  constructor(memory, options) {
    this.memory = memory;
    this.#hooks = options?.hooks;
    this.#swiHandler = options?.swiHandler;
  }
  /**
   * Set the banked SP for a given mode without switching modes.
   * Used to initialize stack pointers (e.g. GBA BIOS sets IRQ/SVC stacks).
   */
  setBankedSP(mode, value) {
    const bankIdx = SP_LR_BANK_INDEX[mode];
    if (bankIdx !== void 0) {
      this.#bankedSP[bankIdx] = value;
    }
  }
  /**
   * The stack pointer of `mode`: the live register when the CPU is in that mode,
   * else its bank. Undefined for a mode that has no bank.
   *
   * An unwinder crossing an exception boundary needs another mode's sp and lr, and
   * the alternative to reading them is `serialize()`, which copies six arrays.
   */
  getBankedSP(mode) {
    if (mode === this.getMode()) {
      return this.registers[SP];
    }
    const bankIdx = SP_LR_BANK_INDEX[mode];
    return bankIdx === void 0 ? void 0 : this.#bankedSP[bankIdx];
  }
  /** The link register of `mode`, on the same terms as {@link getBankedSP}. */
  getBankedLR(mode) {
    if (mode === this.getMode()) {
      return this.registers[LR];
    }
    const bankIdx = SP_LR_BANK_INDEX[mode];
    return bankIdx === void 0 ? void 0 : this.#bankedLR[bankIdx];
  }
  /** The SPSR of `mode` — what it interrupted — without switching into it. Undefined for USR/SYS. */
  getBankedSPSR(mode) {
    const idx = SPSR_BANK_INDEX[mode];
    return idx === void 0 ? void 0 : this.#spsr[idx];
  }
  // ─── CPSR Accessors ──────────────────────────────────────────────
  /** Get condition flags from CPSR as a CpsrFlags object */
  get flags() {
    return {
      n: this.getN(),
      z: this.getZ(),
      c: this.getC(),
      v: this.getV()
    };
  }
  /** Get Negative flag */
  getN() {
    return (this.cpsr & 1 << CPSR_N) !== 0;
  }
  /** Get Zero flag */
  getZ() {
    return (this.cpsr & 1 << CPSR_Z) !== 0;
  }
  /** Get Carry flag */
  getC() {
    return (this.cpsr & 1 << CPSR_C) !== 0;
  }
  /** Get Overflow flag */
  getV() {
    return (this.cpsr & 1 << CPSR_V) !== 0;
  }
  /** Get Thumb state bit */
  getT() {
    return (this.cpsr & 1 << CPSR_T) !== 0;
  }
  /** Get current CPU mode */
  getMode() {
    return this.cpsr & CPSR_MODE_MASK;
  }
  /** Set Negative flag */
  setN(val) {
    if (val) {
      this.cpsr |= 1 << CPSR_N;
    } else {
      this.cpsr &= ~(1 << CPSR_N);
    }
  }
  /** Set Zero flag */
  setZ(val) {
    if (val) {
      this.cpsr |= 1 << CPSR_Z;
    } else {
      this.cpsr &= ~(1 << CPSR_Z);
    }
  }
  /** Set Carry flag */
  setC(val) {
    if (val) {
      this.cpsr |= 1 << CPSR_C;
    } else {
      this.cpsr &= ~(1 << CPSR_C);
    }
  }
  /** Set Overflow flag */
  setV(val) {
    if (val) {
      this.cpsr |= 1 << CPSR_V;
    } else {
      this.cpsr &= ~(1 << CPSR_V);
    }
  }
  /** Set Thumb state bit */
  setT(val) {
    if (val) {
      this.cpsr |= 1 << CPSR_T;
    } else {
      this.cpsr &= ~(1 << CPSR_T);
    }
  }
  /** Set all four condition flags at once from an AluResult */
  setFlags(n, z, c, v) {
    this.setN(n);
    this.setZ(z);
    this.setC(c);
    this.setV(v);
  }
  /** Set NZ flags from a result value, leave C and V unchanged */
  setNZ(result) {
    const u = result >>> 0;
    this.setN((u & 2147483648) !== 0);
    this.setZ(u === 0);
  }
  // ─── SPSR Access ─────────────────────────────────────────────────
  /** Get the SPSR for the current mode. Returns 0 for USR/SYS (no SPSR). */
  getSPSR() {
    const mode = this.getMode();
    const idx = SPSR_BANK_INDEX[mode];
    if (idx === void 0) {
      return 0;
    }
    return this.#spsr[idx];
  }
  /** Set the SPSR for the current mode. No-op for USR/SYS. */
  setSPSR(value) {
    const mode = this.getMode();
    const idx = SPSR_BANK_INDEX[mode];
    if (idx === void 0) {
      return;
    }
    this.#spsr[idx] = value;
  }
  // ─── Mode Switching ──────────────────────────────────────────────
  /**
   * Switch CPU mode. Saves banked registers from the old mode
   * and restores them for the new mode.
   */
  switchMode(newMode) {
    const oldMode = this.getMode();
    if (oldMode === newMode) {
      return;
    }
    if (!isValidMode(newMode)) {
      return;
    }
    this.#saveBankedRegisters(oldMode);
    this.cpsr = this.cpsr & ~CPSR_MODE_MASK | newMode;
    this.#restoreBankedRegisters(newMode);
  }
  /**
   * Save current SP/LR (and r8-r12 for FIQ) into the bank for the given mode.
   */
  #saveBankedRegisters(mode) {
    const bankIdx = SP_LR_BANK_INDEX[mode];
    if (bankIdx !== void 0) {
      this.#bankedSP[bankIdx] = this.registers[SP];
      this.#bankedLR[bankIdx] = this.registers[LR];
    }
    if (mode === MODE_FIQ) {
      for (let i = 0; i < 5; i++) {
        this.#fiqBankedR8to12[i] = this.registers[8 + i];
      }
    } else {
      for (let i = 0; i < 5; i++) {
        this.#usrBankedR8to12[i] = this.registers[8 + i];
      }
    }
  }
  /**
   * Restore SP/LR (and r8-r12 for FIQ) from the bank for the given mode.
   */
  #restoreBankedRegisters(mode) {
    const bankIdx = SP_LR_BANK_INDEX[mode];
    if (bankIdx !== void 0) {
      this.registers[SP] = this.#bankedSP[bankIdx];
      this.registers[LR] = this.#bankedLR[bankIdx];
    }
    if (mode === MODE_FIQ) {
      for (let i = 0; i < 5; i++) {
        this.registers[8 + i] = this.#fiqBankedR8to12[i];
      }
    } else {
      for (let i = 0; i < 5; i++) {
        this.registers[8 + i] = this.#usrBankedR8to12[i];
      }
    }
  }
  // ─── Public API ──────────────────────────────────────────────────
  /**
   * Whether `step()` refuses to run because the CPU stopped itself at the sentinel return
   * address, as opposed to a debug hook having refused one instruction.
   */
  get halted() {
    return this.#halted;
  }
  /** Whether the last `step()` ran nothing because a debug hook refused the instruction at PC. */
  get refused() {
    return this.#refused;
  }
  /** Attach or detach debug hooks */
  setDebugHooks(hooks) {
    this.#hooks = hooks;
  }
  /**
   * Call `onExecute` every time the instruction at `address` is about to run, and
   * return a disposer. Several watchpoints may share an address, and registering one
   * does not disturb {@link setDebugHooks}.
   *
   * This is the only way to observe execution soundly. Sampling the PC between frames
   * sees whatever the CPU happens to be doing at a frame boundary — on a game that
   * idles in a BIOS wait loop, that is one address out of the thousands executed, so
   * every other address reads as "never reached".
   */
  addExecWatchpoint(address, onExecute) {
    const key = address >>> 0;
    const list = this.#execWatch.get(key) ?? [];
    list.push(onExecute);
    this.#execWatch.set(key, list);
    this.#execWatchActive = true;
    return () => {
      const current = this.#execWatch.get(key);
      if (!current) {
        return;
      }
      const i = current.indexOf(onExecute);
      if (i >= 0) {
        current.splice(i, 1);
      }
      if (current.length === 0) {
        this.#execWatch.delete(key);
      }
      this.#execWatchActive = this.#execWatch.size > 0;
    };
  }
  /** Fire any execution watchpoints registered at `address`. */
  #fireExecWatch(address) {
    const list = this.#execWatch.get(address);
    if (!list) {
      return;
    }
    for (const cb of list.slice()) {
      cb(address);
    }
  }
  /** Register a stub for an external function call */
  registerStub(symbolName) {
    const addr = this.#nextStub;
    this.#stubs.set(addr, symbolName);
    this.memory.write16(addr, 18288);
    this.#nextStub += 4;
    return addr;
  }
  /** Serialize to a plain snapshot. */
  serialize() {
    return {
      registers: new Uint32Array(this.registers),
      cpsr: this.cpsr,
      bankedSP: new Uint32Array(this.#bankedSP),
      bankedLR: new Uint32Array(this.#bankedLR),
      fiqBankedR8to12: new Uint32Array(this.#fiqBankedR8to12),
      usrBankedR8to12: new Uint32Array(this.#usrBankedR8to12),
      spsr: new Uint32Array(this.#spsr),
      halted: this.#halted,
      pipeline: Uint32Array.of(this.#pipelineAddress, this.#decodedOpcode, this.#fetchedOpcode, this.#pipelineThumb ? 1 : 0)
    };
  }
  /** Restore from a snapshot. */
  deserialize(snap) {
    this.registers.set(snap.registers);
    this.cpsr = snap.cpsr;
    this.#bankedSP.set(snap.bankedSP);
    this.#bankedLR.set(snap.bankedLR);
    this.#fiqBankedR8to12.set(snap.fiqBankedR8to12);
    this.#usrBankedR8to12.set(snap.usrBankedR8to12);
    this.#spsr.set(snap.spsr);
    this.#halted = snap.halted;
    const pipeline = snap.pipeline;
    this.#pipelineAddress = pipeline ? pipeline[0] : PIPELINE_EMPTY;
    this.#decodedOpcode = pipeline ? pipeline[1] : 0;
    this.#fetchedOpcode = pipeline ? pipeline[2] : 0;
    this.#pipelineThumb = pipeline ? pipeline[3] === 1 : false;
  }
  /** Reset CPU state for a new execution */
  resetState() {
    this.registers.fill(0);
    this.cpsr = MODE_SYS | 1 << CPSR_I | 1 << CPSR_F;
    this.#spsr.fill(0);
    this.#fiqBankedR8to12.fill(0);
    this.#usrBankedR8to12.fill(0);
    this.#bankedSP.fill(0);
    this.#bankedLR.fill(0);
    this.#externalCalls = [];
    this.#halted = false;
    this.#pipelineAddress = PIPELINE_EMPTY;
  }
  /**
   * The opcode the pipeline fetched last: [$+8] in ARM state and [$+4] in Thumb state while the
   * instruction at $ executes. Open-bus reads are built from it (GBATEK "GBA Unpredictable Things";
   * mGBA `cpu->prefetch[1]`).
   */
  get prefetchedOpcode() {
    return this.#fetchedOpcode;
  }
  /** The opcode in the decode stage: [$+4] in ARM state, [$+2] in Thumb state (mGBA `cpu->prefetch[0]`). */
  get decodedOpcode() {
    return this.#decodedOpcode;
  }
  /**
   * Empty the pipeline, so the next step refills it from memory at no cost, as after a PC set from
   * outside. For code a debugger overwrites; a store the program makes keeps the fetched opcodes,
   * as on hardware.
   */
  flushPipeline() {
    this.#pipelineAddress = PIPELINE_EMPTY;
  }
  /** Check if IRQs are disabled (CPSR I bit set) */
  irqDisabled() {
    return (this.cpsr & 1 << CPSR_I) !== 0;
  }
  /**
   * Enter IRQ exception.
   *
   * Standard ARM7TDMI exception entry:
   * 1. Save CPSR to SPSR_irq
   * 2. Switch to IRQ mode
   * 3. Set LR_irq to return address (next instruction + 4)
   * 4. Set I bit (disable further IRQs)
   * 5. Clear T bit (enter ARM state)
   * 6. Set PC to IRQ vector (0x00000018)
   *
   * On the GBA the BIOS code at 0x18 (gba-emulator bios-image.ts) handles:
   * - Saving registers to IRQ stack
   * - Calling the user's handler from [0x03007FFC]
   * - Restoring registers and returning from IRQ
   *
   * Returns the cycles the entry takes: the N+S refill at the vector, which with the S fetch that
   * ended the previous instruction makes GBATEK's 2S+1N for an exception. Nothing charges the fetch
   * the handler's first instruction starts with; that gives the request-to-handler time
   * mgba-suite's "Timer IRQ" tests measure on hardware.
   */
  enterIrq() {
    this.#cycles = 0;
    const savedCpsr = this.cpsr;
    const returnAddr = this.registers[PC] + 4 >>> 0;
    this.switchMode(MODE_IRQ);
    this.registers[LR] = returnAddr;
    this.setSPSR(savedCpsr);
    this.cpsr |= 1 << CPSR_I;
    this.cpsr &= ~(1 << CPSR_T);
    this.#branchTo(24);
    return this.#cycles;
  }
  /**
   * Enter the Software Interrupt exception: SVC mode with LR_svc the address of the instruction
   * after the SWI and SPSR_svc the CPSR it ran under, IRQs disabled, ARM state, PC at the 0x08
   * vector (GBATEK "ARM CPU Exceptions"). Called while the SWI executes, when registers[PC] already
   * holds that next address.
   */
  #enterSwi() {
    const savedCpsr = this.cpsr;
    const returnAddr = this.registers[PC];
    this.switchMode(MODE_SVC);
    this.registers[LR] = returnAddr;
    this.setSPSR(savedCpsr);
    this.cpsr |= 1 << CPSR_I;
    this.cpsr &= ~(1 << CPSR_T);
    this.#branchTo(8);
  }
  /** Enter Undefined Instruction exception */
  enterUnd(instrAddr) {
    const savedCpsr = this.cpsr;
    const isThumb = !!(this.cpsr & 1 << CPSR_T);
    const returnAddr = isThumb ? instrAddr + 2 >>> 0 : instrAddr + 4 >>> 0;
    this.switchMode(MODE_UND);
    this.registers[LR] = returnAddr;
    this.setSPSR(savedCpsr);
    this.cpsr |= 1 << CPSR_I;
    this.cpsr &= ~(1 << CPSR_T);
    this.#branchTo(4);
  }
  /**
   * Execute one instruction (ARM or Thumb based on T bit) and return the cycles it took: its data
   * accesses, internal cycles and branch refill, then the opcode fetch the next instruction begins
   * with. Returns 0 when nothing ran: the CPU is halted (`halted`), a debug hook refused the
   * instruction (`refused`), or the instruction halted the CPU at the sentinel return address. A
   * call into a registered stub returns 1.
   *
   * A PC set from outside (a host, the debugger) refills the pipeline here at no cost, the first
   * instruction's fetch included; a branch the program takes pays for its refill.
   */
  step() {
    this.#refused = false;
    if (this.#halted) {
      return 0;
    }
    const pc = this.registers[PC];
    if (isSentinel(pc)) {
      this.#halted = true;
      return 0;
    }
    const pcAligned = this.getT() ? pc & ~1 : pc & ~3;
    const stubName = this.#stubs.get(pcAligned);
    if (stubName !== void 0) {
      this.#externalCalls.push({
        callSite: pcAligned,
        targetAddress: pcAligned,
        symbolName: stubName,
        r0: this.registers[0],
        r1: this.registers[1],
        r2: this.registers[2],
        r3: this.registers[3]
      });
      this.registers[0] = 0;
      const returnAddr = this.registers[LR];
      this.registers[PC] = returnAddr & ~1;
      return 1;
    }
    if (this.getT()) {
      return this.#stepThumb();
    } else {
      return this.#stepArm();
    }
  }
  /** Run until halt or instruction limit */
  run(maxInstructions) {
    const trackable = this.memory;
    trackable.resetWriteLog?.();
    this.#externalCalls = [];
    let count = 0;
    while (count < maxInstructions && this.step()) {
      count++;
    }
    return {
      registers: new Uint32Array(this.registers),
      cpsr: this.flags,
      memoryWrites: trackable.getWriteLog?.() ?? [],
      externalCalls: [...this.#externalCalls],
      instructionsExecuted: count,
      completed: this.#halted
    };
  }
  // ─── Pipeline and Register Helpers ───────────────────────────────
  /** Refill the pipeline from `address`: what a branch does in its two refill cycles. */
  #fillPipeline(address, thumb) {
    if (thumb) {
      this.#decodedOpcode = this.memory.fetch16(address);
      this.#fetchedOpcode = this.memory.fetch16(address + 2 >>> 0);
    } else {
      this.#decodedOpcode = this.memory.fetch32(address);
      this.#fetchedOpcode = this.memory.fetch32(address + 4 >>> 0);
    }
    this.#pipelineAddress = address;
    this.#pipelineThumb = thumb;
    this.#nextFetchSequential = true;
  }
  /**
   * Write the PC as a branch does: aligned for the current instruction set (mGBA ARM_WRITE_PC and
   * THUMB_WRITE_PC mask with -WORD_SIZE), with the pipeline refilled from the target. The refill
   * is an N fetch of the target and an S fetch of the opcode after it, the 1N+1S every branch adds
   * to the instruction's own fetch (GBATEK: B 2S+1N).
   */
  #branchTo(target) {
    const thumb = this.getT();
    const width = thumb ? 2 : 4;
    const address = (thumb ? target & ~1 : target & ~3) >>> 0;
    this.registers[PC] = address;
    this.#cycles += this.memory.fetchCycles(address, width, false) + this.memory.fetchCycles(address + width >>> 0, width, true);
    this.#fillPipeline(address, thumb);
  }
  // ─── Cycle Accounting ────────────────────────────────────────────
  /**
   * The opcode fetch that ends an instruction: the one the next instruction's first cycle makes,
   * [$+8] in ARM state and [$+4] in Thumb state, $ being that next instruction. Counting it here
   * puts the clock between two instructions after that fetch, at the cycle of the next
   * instruction's first data access, which is when its I/O sees the hardware.
   */
  #chargeNextFetch() {
    const width = this.#pipelineThumb ? 2 : 4;
    const address = this.#pipelineAddress + 2 * width >>> 0;
    this.#cycles += this.memory.fetchCycles(address, width, this.#nextFetchSequential);
  }
  /** A data access, in its place among the instruction's cycles; the next fetch is nonsequential. */
  #chargeAccess(address, width, sequential) {
    this.#cycles += this.memory.dataCycles(address, width, sequential);
    this.#nextFetchSequential = false;
  }
  /** Internal cycles, in which the bus is idle; the next fetch is nonsequential. */
  #chargeInternal(cycles) {
    this.memory.idle(cycles);
    this.#cycles += cycles;
    this.#nextFetchSequential = false;
  }
  /** A load: its N data cycle, then the I cycle that writes the register (GBATEK LDR: 1S+1N+1I). */
  #chargeLoad(address, width) {
    this.#chargeAccess(address, width, false);
    this.#chargeInternal(1);
  }
  /** A store: its N data cycle (GBATEK STR: 2N, the store and the nonsequential fetch after it). */
  #chargeStore(address, width) {
    this.#chargeAccess(address, width, false);
  }
  /**
   * Restore the CPSR from the current mode's SPSR, the return from an exception. USR and SYS have
   * no SPSR, and there the CPSR stays as it is (mGBA `_ARMModeHasSPSR`). Returns whether it did.
   */
  #restoreCpsrFromSpsr() {
    const idx = SPSR_BANK_INDEX[this.getMode()];
    if (idx === void 0) {
      return false;
    }
    const spsr = this.#spsr[idx];
    this.switchMode(spsr & CPSR_MODE_MASK);
    this.cpsr = spsr;
    return true;
  }
  /** Register `index` as User mode sees it, whatever the current mode (LDM/STM with the S bit). */
  #readUserRegister(index) {
    const mode = this.getMode();
    if (index >= 8 && index <= 12 && mode === MODE_FIQ) {
      return this.#usrBankedR8to12[index - 8];
    }
    if ((index === SP || index === LR) && mode !== MODE_USR && mode !== MODE_SYS) {
      return index === SP ? this.#bankedSP[0] : this.#bankedLR[0];
    }
    return this.registers[index];
  }
  /** Write register `index` of the User mode bank, whatever the current mode. */
  #writeUserRegister(index, value) {
    const mode = this.getMode();
    if (index >= 8 && index <= 12 && mode === MODE_FIQ) {
      this.#usrBankedR8to12[index - 8] = value;
    } else if ((index === SP || index === LR) && mode !== MODE_USR && mode !== MODE_SYS) {
      if (index === SP) {
        this.#bankedSP[0] = value;
      } else {
        this.#bankedLR[0] = value;
      }
    } else {
      this.registers[index] = value;
    }
  }
  // The bus returns the aligned word or halfword (see MemoryBus); the CPU applies the ARM7TDMI
  // rules for a misaligned load (GBATEK "ARM.9 Single Data Transfer", "ARM.10 Halfword Transfer").
  /** LDR: a misaligned word load reads the aligned word rotated right by 8 per byte of offset. */
  #loadWord(address) {
    const value = this.memory.read32(address);
    const rotation = (address & 3) * 8;
    return rotation === 0 ? value >>> 0 : (value >>> rotation | value << 32 - rotation) >>> 0;
  }
  /** LDRH: a misaligned halfword load reads the aligned halfword rotated right by 8. */
  #loadHalfword(address) {
    const value = this.memory.read16(address);
    return address & 1 ? (value >>> 8 | value << 24) >>> 0 : value;
  }
  /** LDRSH: a misaligned signed halfword load sign-extends the byte at the odd address. */
  #loadSignedHalfword(address) {
    const value = this.memory.read16(address);
    return (address & 1 ? signExtend(value >>> 8, 8) : signExtend(value, 16)) >>> 0;
  }
  /** Write a loaded value into `rd`. Loading the PC branches in the current state (no interworking on ARMv4). */
  #writeLoaded(rd, value) {
    if (rd === PC) {
      this.#branchTo(value);
    } else {
      this.registers[rd] = value;
    }
  }
  // ─── Thumb Execution ─────────────────────────────────────────────
  /** Execute one Thumb instruction; returns its cycles, or 0 when nothing ran. */
  #stepThumb() {
    const instrAddr = (this.registers[PC] & ~1) >>> 0;
    if (instrAddr !== this.#pipelineAddress || !this.#pipelineThumb) {
      this.#fillPipeline(instrAddr, true);
    }
    const instr = this.#decodedOpcode;
    if (this.#execWatchActive) {
      this.#fireExecWatch(instrAddr);
    }
    if (this.#hooks?.onInstructionPre) {
      const action = this.#hooks.onInstructionPre(instrAddr, instr);
      if (action === "break") {
        this.#refused = true;
        return 0;
      }
    }
    const fetchAddress = instrAddr + 4 >>> 0;
    this.#decodedOpcode = this.#fetchedOpcode;
    this.#fetchedOpcode = this.memory.fetch16(fetchAddress);
    this.#cycles = 0;
    this.#nextFetchSequential = true;
    this.#pipelineAddress = instrAddr + 2 >>> 0;
    this.registers[PC] = instrAddr + 2 >>> 0;
    this.#executeThumb(instr, instrAddr);
    if (!this.#halted) {
      this.#chargeNextFetch();
    }
    this.#hooks?.onInstructionPost?.(instrAddr, instr);
    return this.#halted ? 0 : this.#cycles;
  }
  /** Decode and execute a single 16-bit Thumb instruction. */
  #executeThumb(instr, instrAddr) {
    const op = instr >>> 8;
    if ((instr & 63488) === 61440) {
      this.#thumbBlPrefix(instr);
      return;
    }
    if ((instr & 63488) === 63488) {
      this.#thumbBlSuffix(instr);
      return;
    }
    if ((instr & 63488) === 57344) {
      const offset11 = signExtend(instr & 2047, 11);
      this.#branchTo(this.registers[PC] + 2 + offset11 * 2);
      return;
    }
    if ((instr & 63488) === 59392 || (instr & 65280) === 56832) {
      this.enterUnd(instrAddr);
      return;
    }
    if ((instr & 65280) === 57088) {
      this.#softwareInterrupt(instr & 255);
      return;
    }
    if ((instr & 61440) === 53248) {
      this.#thumbCondBranch(instr);
      return;
    }
    if ((instr & 62976) === 46080) {
      this.#thumbPushPop(instr);
      return;
    }
    if ((op & 255) === 176) {
      const s = bit(instr, 7);
      const offset7 = (instr & 127) << 2;
      if (s === 0) {
        this.registers[SP] = this.registers[SP] + offset7 >>> 0;
      } else {
        this.registers[SP] = this.registers[SP] - offset7 >>> 0;
      }
      return;
    }
    if ((instr & 61440) === 36864) {
      const l = bit(instr, 11);
      const rd = bits(instr, 10, 8);
      const offset8 = (instr & 255) << 2;
      const address = this.registers[SP] + offset8 >>> 0;
      if (l === 1) {
        this.#chargeLoad(address, 4);
        this.registers[rd] = this.#loadWord(address);
      } else {
        this.#chargeStore(address, 4);
        this.memory.write32(address, this.registers[rd]);
      }
      return;
    }
    if ((instr & 61440) === 40960) {
      const sp = bit(instr, 11);
      const rd = bits(instr, 10, 8);
      const offset8 = (instr & 255) << 2;
      if (sp === 0) {
        const base = (this.registers[PC] + 2 & ~3) >>> 0;
        this.registers[rd] = base + offset8 >>> 0;
      } else {
        this.registers[rd] = this.registers[SP] + offset8 >>> 0;
      }
      return;
    }
    if ((instr & 61440) === 32768) {
      const l = bit(instr, 11);
      const offset5 = bits(instr, 10, 6);
      const rb = bits(instr, 5, 3);
      const rd = bits(instr, 2, 0);
      const address = this.registers[rb] + (offset5 << 1) >>> 0;
      if (l === 1) {
        this.#chargeLoad(address, 2);
        this.registers[rd] = this.#loadHalfword(address);
      } else {
        this.#chargeStore(address, 2);
        this.memory.write16(address, this.registers[rd]);
      }
      return;
    }
    if ((instr & 57344) === 24576) {
      this.#thumbImmOffsetLoadStore(instr);
      return;
    }
    if ((instr & 61952) === 20992) {
      this.#thumbSignExtLoadStore(instr);
      return;
    }
    if ((instr & 61952) === 20480) {
      this.#thumbRegOffsetLoadStore(instr);
      return;
    }
    if ((instr & 63488) === 18432) {
      const rd = bits(instr, 10, 8);
      const offset8 = (instr & 255) << 2;
      const base = (this.registers[PC] + 2 & ~3) >>> 0;
      const address = base + offset8 >>> 0;
      this.#chargeLoad(address, 4);
      this.registers[rd] = this.#loadWord(address);
      return;
    }
    if ((instr & 64512) === 17408) {
      this.#thumbHiRegBx(instr);
      return;
    }
    if ((instr & 64512) === 16384) {
      this.#thumbAluOp(instr);
      return;
    }
    if ((instr & 57344) === 8192) {
      this.#thumbImmOp(instr);
      return;
    }
    if ((instr & 63488) === 6144) {
      this.#thumbAddSub(instr);
      return;
    }
    if ((instr & 57344) === 0) {
      this.#thumbShifted(instr);
      return;
    }
    if ((instr & 61440) === 49152) {
      this.#thumbBlockTransfer(instr);
      return;
    }
  }
  // ── Thumb instruction implementations ─────────────────────────────
  #thumbShifted(instr) {
    const op = bits(instr, 12, 11);
    const offset5 = bits(instr, 10, 6);
    const rs = bits(instr, 5, 3);
    const rd = bits(instr, 2, 0);
    const rsVal = this.registers[rs] | 0;
    let result;
    let carry;
    switch (op) {
      case 0:
        [result, carry] = lsl(rsVal, offset5, this.getC());
        break;
      case 1:
        [result, carry] = lsr(rsVal, offset5, this.getC(), true);
        break;
      case 2:
        [result, carry] = asr(rsVal, offset5, this.getC(), true);
        break;
      default:
        return;
    }
    this.registers[rd] = result >>> 0;
    this.setN((result & 2147483648) !== 0);
    this.setZ(result >>> 0 === 0);
    this.setC(carry);
  }
  #thumbAddSub(instr) {
    const i = bit(instr, 10);
    const op = bit(instr, 9);
    const rnImm = bits(instr, 8, 6);
    const rs = bits(instr, 5, 3);
    const rd = bits(instr, 2, 0);
    const rsVal = this.registers[rs];
    const operand = i === 1 ? rnImm : this.registers[rnImm];
    const alu = op === 0 ? addWithFlags(rsVal | 0, operand | 0) : subWithFlags(rsVal | 0, operand | 0);
    this.registers[rd] = alu.value >>> 0;
    this.setFlags(alu.n, alu.z, alu.c, alu.v);
  }
  #thumbImmOp(instr) {
    const op = bits(instr, 12, 11);
    const rd = bits(instr, 10, 8);
    const imm8 = instr & 255;
    const rdVal = this.registers[rd];
    switch (op) {
      case 0:
        this.registers[rd] = imm8;
        this.setN(false);
        this.setZ(imm8 === 0);
        return;
      case 1: {
        const alu = subWithFlags(rdVal | 0, imm8);
        this.setFlags(alu.n, alu.z, alu.c, alu.v);
        return;
      }
      case 2: {
        const alu = addWithFlags(rdVal | 0, imm8);
        this.registers[rd] = alu.value >>> 0;
        this.setFlags(alu.n, alu.z, alu.c, alu.v);
        return;
      }
      case 3: {
        const alu = subWithFlags(rdVal | 0, imm8);
        this.registers[rd] = alu.value >>> 0;
        this.setFlags(alu.n, alu.z, alu.c, alu.v);
        return;
      }
    }
  }
  #thumbAluOp(instr) {
    const op = bits(instr, 9, 6);
    const rs = bits(instr, 5, 3);
    const rd = bits(instr, 2, 0);
    const rdVal = this.registers[rd] | 0;
    const rsVal = this.registers[rs] | 0;
    let result;
    let carry = this.getC();
    let overflow = this.getV();
    let writeResult = true;
    switch (op) {
      case 0:
        result = rdVal & rsVal;
        break;
      case 1:
        result = rdVal ^ rsVal;
        break;
      // A shift by a register spends an I cycle reading the amount (GBATEK THUMB.4: 1S+1I).
      case 2: {
        const amount = rsVal & 255;
        [result, carry] = lsl(rdVal, amount, this.getC());
        this.#chargeInternal(1);
        break;
      }
      case 3: {
        const amount = rsVal & 255;
        [result, carry] = lsr(rdVal, amount, this.getC());
        this.#chargeInternal(1);
        break;
      }
      case 4: {
        const amount = rsVal & 255;
        [result, carry] = asr(rdVal, amount, this.getC());
        this.#chargeInternal(1);
        break;
      }
      case 5: {
        const alu = addWithFlags(rdVal, rsVal, this.getC() ? 1 : 0);
        result = alu.value;
        carry = alu.c;
        overflow = alu.v;
        break;
      }
      case 6: {
        const alu = subWithFlags(rdVal, rsVal, this.getC() ? 1 : 0);
        result = alu.value;
        carry = alu.c;
        overflow = alu.v;
        break;
      }
      case 7: {
        const amount = rsVal & 255;
        [result, carry] = ror(rdVal, amount, this.getC());
        this.#chargeInternal(1);
        break;
      }
      case 8:
        result = rdVal & rsVal;
        writeResult = false;
        break;
      case 9: {
        const alu = subWithFlags(0, rsVal);
        result = alu.value;
        carry = alu.c;
        overflow = alu.v;
        break;
      }
      case 10: {
        const alu = subWithFlags(rdVal, rsVal);
        result = alu.value;
        carry = alu.c;
        overflow = alu.v;
        writeResult = false;
        break;
      }
      case 11: {
        const alu = addWithFlags(rdVal, rsVal);
        result = alu.value;
        carry = alu.c;
        overflow = alu.v;
        writeResult = false;
        break;
      }
      case 12:
        result = rdVal | rsVal;
        break;
      case 13:
        result = Math.imul(rdVal, rsVal);
        carry = multiplyCarry(rsVal, rdVal, 0);
        this.#chargeInternal(multiplierCycles(rdVal, true));
        break;
      case 14:
        result = rdVal & ~rsVal;
        break;
      case 15:
        result = ~rsVal;
        break;
      default:
        return;
    }
    if (writeResult) {
      this.registers[rd] = result >>> 0;
    }
    this.setN((result & 2147483648) !== 0);
    this.setZ(result >>> 0 === 0);
    this.setC(carry);
    this.setV(overflow);
  }
  #thumbHiRegBx(instr) {
    const op = bits(instr, 9, 8);
    const hd = bit(instr, 7);
    const hs = bit(instr, 6);
    const rs = bits(instr, 5, 3) | hs << 3;
    const rd = bits(instr, 2, 0) | hd << 3;
    let rsVal = this.registers[rs];
    if (rs === PC) {
      rsVal = rsVal + 2 >>> 0;
    }
    let rdVal = this.registers[rd];
    if (rd === PC) {
      rdVal = rdVal + 2 >>> 0;
    }
    switch (op) {
      case 0:
        if (rd === PC) {
          this.#branchTo(rdVal + rsVal);
        } else {
          this.registers[rd] = rdVal + rsVal >>> 0;
        }
        break;
      case 1: {
        const alu = subWithFlags(rdVal | 0, rsVal | 0);
        this.setFlags(alu.n, alu.z, alu.c, alu.v);
        break;
      }
      case 2:
        if (rd === PC) {
          this.#branchTo(rsVal);
        } else {
          this.registers[rd] = rsVal;
        }
        break;
      case 3:
        if (isSentinel(rsVal)) {
          this.#halted = true;
          return;
        }
        this.setT((rsVal & 1) !== 0);
        this.#branchTo(rsVal);
        break;
    }
  }
  #thumbRegOffsetLoadStore(instr) {
    const l = bit(instr, 11);
    const b = bit(instr, 10);
    const ro = bits(instr, 8, 6);
    const rb = bits(instr, 5, 3);
    const rd = bits(instr, 2, 0);
    const address = this.registers[rb] + this.registers[ro] >>> 0;
    const width = b === 1 ? 1 : 4;
    if (l === 1) {
      this.#chargeLoad(address, width);
      this.registers[rd] = b === 1 ? this.memory.read8(address) : this.#loadWord(address);
    } else {
      this.#chargeStore(address, width);
      if (b === 1) {
        this.memory.write8(address, this.registers[rd]);
      } else {
        this.memory.write32(address, this.registers[rd]);
      }
    }
  }
  #thumbSignExtLoadStore(instr) {
    const h = bit(instr, 11);
    const s = bit(instr, 10);
    const ro = bits(instr, 8, 6);
    const rb = bits(instr, 5, 3);
    const rd = bits(instr, 2, 0);
    const address = this.registers[rb] + this.registers[ro] >>> 0;
    if (s === 0 && h === 0) {
      this.#chargeStore(address, 2);
      this.memory.write16(address, this.registers[rd]);
      return;
    }
    this.#chargeLoad(address, s === 1 && h === 0 ? 1 : 2);
    if (s === 0) {
      this.registers[rd] = this.#loadHalfword(address);
    } else if (h === 0) {
      this.registers[rd] = signExtend(this.memory.read8(address), 8) >>> 0;
    } else {
      this.registers[rd] = this.#loadSignedHalfword(address);
    }
  }
  #thumbImmOffsetLoadStore(instr) {
    const b = bit(instr, 12);
    const l = bit(instr, 11);
    const offset5 = bits(instr, 10, 6);
    const rb = bits(instr, 5, 3);
    const rd = bits(instr, 2, 0);
    const base = this.registers[rb];
    const offset = b === 0 ? offset5 << 2 : offset5;
    const address = base + offset >>> 0;
    const width = b === 1 ? 1 : 4;
    if (l === 1) {
      this.#chargeLoad(address, width);
      this.registers[rd] = b === 1 ? this.memory.read8(address) : this.#loadWord(address);
    } else {
      this.#chargeStore(address, width);
      if (b === 1) {
        this.memory.write8(address, this.registers[rd]);
      } else {
        this.memory.write32(address, this.registers[rd]);
      }
    }
  }
  /** Format 14: PUSH is STMDB SP! with LR as bit 14; POP is LDMIA SP! with PC as bit 15. */
  #thumbPushPop(instr) {
    const load = bit(instr, 11) === 1;
    const extra = bit(instr, 8) === 1 ? load ? 1 << PC : 1 << LR : 0;
    const rlist = instr & 255 | extra;
    this.#blockTransfer(SP, rlist, load, !load, load, true, false, this.registers[PC] + 4 >>> 0);
  }
  /** Format 15: LDMIA/STMIA Rb!, {Rlist}. */
  #thumbBlockTransfer(instr) {
    const load = bit(instr, 11) === 1;
    const rb = bits(instr, 10, 8);
    this.#blockTransfer(rb, instr & 255, load, false, true, true, false, this.registers[PC] + 4 >>> 0);
  }
  #thumbCondBranch(instr) {
    const cond = bits(instr, 11, 8);
    const offset8 = signExtend(instr & 255, 8);
    if (!checkCondition(cond, this.getN(), this.getZ(), this.getC(), this.getV())) {
      return;
    }
    this.#branchTo(this.registers[PC] + 2 + offset8 * 2);
  }
  #thumbBlPrefix(instr) {
    const offset11 = signExtend(instr & 2047, 11);
    this.registers[LR] = this.registers[PC] + 2 + (offset11 << 12) >>> 0;
  }
  #thumbBlSuffix(instr) {
    const offset11 = (instr & 2047) << 1;
    const target = this.registers[LR] + offset11 >>> 0;
    this.registers[LR] = (this.registers[PC] | 1) >>> 0;
    this.#branchTo(target);
  }
  // ─── ARM Execution ───────────────────────────────────────────────
  /** Execute one ARM (32-bit) instruction; returns its cycles, or 0 when nothing ran. */
  #stepArm() {
    const instrAddr = (this.registers[PC] & ~3) >>> 0;
    if (instrAddr !== this.#pipelineAddress || this.#pipelineThumb) {
      this.#fillPipeline(instrAddr, false);
    }
    const instr = this.#decodedOpcode;
    if (this.#execWatchActive) {
      this.#fireExecWatch(instrAddr);
    }
    if (this.#hooks?.onInstructionPre) {
      const action = this.#hooks.onInstructionPre(instrAddr, instr);
      if (action === "break") {
        this.#refused = true;
        return 0;
      }
    }
    const fetchAddress = instrAddr + 8 >>> 0;
    this.#decodedOpcode = this.#fetchedOpcode;
    this.#fetchedOpcode = this.memory.fetch32(fetchAddress);
    this.#cycles = 0;
    this.#nextFetchSequential = true;
    this.#pipelineAddress = instrAddr + 4 >>> 0;
    this.registers[PC] = instrAddr + 4 >>> 0;
    const cond = instr >>> 28 & 15;
    if (checkCondition(cond, this.getN(), this.getZ(), this.getC(), this.getV())) {
      this.#executeArm(instr, instrAddr);
    }
    if (!this.#halted) {
      this.#chargeNextFetch();
    }
    this.#hooks?.onInstructionPost?.(instrAddr, instr);
    return this.#halted ? 0 : this.#cycles;
  }
  /**
   * Decode and execute a single 32-bit ARM instruction.
   *
   * ARM instruction categories by bits 27-25:
   * - 00x: Data Processing / Multiply / Misc
   * - 010: Load/Store Word/Byte (immediate offset)
   * - 011: Load/Store Word/Byte (register offset)
   * - 100: Block Data Transfer (LDM/STM)
   * - 101: Branch (B/BL)
   * - 110: Coprocessor (undefined for GBA)
   * - 111: SWI / Coprocessor
   */
  #executeArm(instr, instrAddr) {
    const bits27_25 = bits(instr, 27, 25);
    switch (bits27_25) {
      case 0:
      case 1:
        this.#armDataProcessingOrMisc(instr, instrAddr);
        break;
      case 2:
        this.#armSingleDataTransferImm(instr);
        break;
      case 3:
        if (bit(instr, 4) === 0) {
          this.#armSingleDataTransferReg(instr);
        } else {
          this.enterUnd(instrAddr);
        }
        break;
      case 4:
        this.#armBlockDataTransfer(instr);
        break;
      case 5:
        this.#armBranch(instr, instrAddr);
        break;
      case 6:
      case 7:
        if (bits27_25 === 7 && bit(instr, 24) === 1) {
          this.#armSwi(instr);
        } else {
          this.enterUnd(instrAddr);
        }
        break;
    }
  }
  // ─── ARM Data Processing / Misc ──────────────────────────────────
  /**
   * Handle ARM data processing instructions and miscellaneous instructions
   * that share the same top bits (27-25 = 00x).
   */
  #armDataProcessingOrMisc(instr, _instrAddr) {
    if ((instr & 264241392) === 144) {
      this.#armMultiply(instr);
      return;
    }
    if ((instr & 260047088) === 8388752) {
      this.#armMultiplyLong(instr);
      return;
    }
    if ((instr & 263196656) === 16777360) {
      this.#armSwap(instr);
      return;
    }
    if ((instr & 268435440) === 19922704) {
      this.#armBx(instr);
      return;
    }
    if ((instr & 234881168) === 144 && (instr & 96) !== 0) {
      this.#armHalfwordTransfer(instr);
      return;
    }
    if ((instr & 264179711) === 17760256) {
      this.#armMrs(instr);
      return;
    }
    if ((instr & 263258096) === 18935808) {
      this.#armMsrReg(instr);
      return;
    }
    if ((instr & 263254016) === 52490240) {
      this.#armMsrImm(instr);
      return;
    }
    this.#armDataProcessing(instr);
  }
  /** ARM barrel shifter: compute the shifter operand and carry out */
  #armBarrelShifter(instr, isImmediate) {
    if (isImmediate) {
      const imm8 = instr & 255;
      const rotate = (instr >>> 8 & 15) * 2;
      if (rotate === 0) {
        return [imm8, this.getC()];
      }
      const result = imm8 >>> rotate | imm8 << 32 - rotate | 0;
      return [result, (result >>> 31 & 1) !== 0];
    }
    const rm = instr & 15;
    let rmVal = this.registers[rm];
    const shiftType = instr >>> 5 & 3;
    const regShift = bit(instr, 4);
    if (rm === PC) {
      rmVal = rmVal + (regShift ? 8 : 4) >>> 0;
    }
    let amount;
    if (regShift) {
      const rsReg = instr >>> 8 & 15;
      amount = this.registers[rsReg] & 255;
      this.#chargeInternal(1);
    } else {
      amount = instr >>> 7 & 31;
    }
    switch (shiftType) {
      case 0:
        return lsl(rmVal | 0, amount, this.getC());
      case 1:
        return lsr(rmVal | 0, amount, this.getC(), !regShift);
      case 2:
        return asr(rmVal | 0, amount, this.getC(), !regShift);
      case 3:
        if (!regShift && amount === 0) {
          const carry = (rmVal & 1) !== 0;
          const result = (this.getC() ? 2147483648 : 0) | rmVal >>> 1 | 0;
          return [result, carry];
        }
        return ror(rmVal | 0, amount, this.getC());
      default:
        return [rmVal, this.getC()];
    }
  }
  /** ARM data processing instructions */
  #armDataProcessing(instr) {
    const isImm = bit(instr, 25);
    const opcode = bits(instr, 24, 21);
    const setFlags = bit(instr, 20) === 1;
    const rn = bits(instr, 19, 16);
    const rd = bits(instr, 15, 12);
    const [op2, shifterCarry] = this.#armBarrelShifter(instr, isImm === 1);
    const regShift = isImm === 0 && bit(instr, 4) === 1;
    let rnVal = this.registers[rn];
    if (rn === PC) {
      rnVal = rnVal + (regShift ? 8 : 4) >>> 0;
    }
    let result;
    let carry = shifterCarry;
    let overflow = this.getV();
    let writeResult = true;
    switch (opcode) {
      case 0:
        result = rnVal & op2;
        break;
      case 1:
        result = rnVal ^ op2;
        break;
      case 2: {
        const alu = subWithFlags(rnVal | 0, op2 | 0);
        result = alu.value;
        carry = alu.c;
        overflow = alu.v;
        break;
      }
      case 3: {
        const alu = subWithFlags(op2 | 0, rnVal | 0);
        result = alu.value;
        carry = alu.c;
        overflow = alu.v;
        break;
      }
      case 4: {
        const alu = addWithFlags(rnVal | 0, op2 | 0);
        result = alu.value;
        carry = alu.c;
        overflow = alu.v;
        break;
      }
      case 5: {
        const alu = addWithFlags(rnVal | 0, op2 | 0, this.getC() ? 1 : 0);
        result = alu.value;
        carry = alu.c;
        overflow = alu.v;
        break;
      }
      case 6: {
        const alu = subWithFlags(rnVal | 0, op2 | 0, this.getC() ? 1 : 0);
        result = alu.value;
        carry = alu.c;
        overflow = alu.v;
        break;
      }
      case 7: {
        const alu = subWithFlags(op2 | 0, rnVal | 0, this.getC() ? 1 : 0);
        result = alu.value;
        carry = alu.c;
        overflow = alu.v;
        break;
      }
      case 8:
        result = rnVal & op2;
        writeResult = false;
        break;
      case 9:
        result = rnVal ^ op2;
        writeResult = false;
        break;
      case 10: {
        const alu = subWithFlags(rnVal | 0, op2 | 0);
        result = alu.value;
        carry = alu.c;
        overflow = alu.v;
        writeResult = false;
        break;
      }
      case 11: {
        const alu = addWithFlags(rnVal | 0, op2 | 0);
        result = alu.value;
        carry = alu.c;
        overflow = alu.v;
        writeResult = false;
        break;
      }
      case 12:
        result = rnVal | op2;
        break;
      case 13:
        result = op2;
        break;
      case 14:
        result = rnVal & ~op2;
        break;
      case 15:
        result = ~op2;
        break;
      default:
        return;
    }
    const restoredCpsr = setFlags && rd === PC && this.#restoreCpsrFromSpsr();
    if (setFlags && !restoredCpsr) {
      this.setN((result & 2147483648) !== 0);
      this.setZ(result >>> 0 === 0);
      this.setC(carry);
      this.setV(overflow);
    }
    if (writeResult) {
      if (rd === PC) {
        this.#branchTo(result);
      } else {
        this.registers[rd] = result >>> 0;
      }
    }
  }
  // ─── ARM Multiply ────────────────────────────────────────────────
  /** ARM multiply: MUL, MLA */
  #armMultiply(instr) {
    const accumulate = bit(instr, 21) === 1;
    const setFlags = bit(instr, 20) === 1;
    const rd = bits(instr, 19, 16);
    const rn = bits(instr, 15, 12);
    const rs = bits(instr, 11, 8);
    const rm = instr & 15;
    const multiplicand = this.registers[rm];
    const multiplier = this.registers[rs];
    const accumulator = accumulate ? this.registers[rn] : 0;
    const result = Math.imul(multiplicand, multiplier) + accumulator | 0;
    this.#chargeInternal(multiplierCycles(multiplier, true) + (accumulate ? 1 : 0));
    this.registers[rd] = result >>> 0;
    if (setFlags) {
      this.setN((result & 2147483648) !== 0);
      this.setZ(result >>> 0 === 0);
      this.setC(multiplyCarry(multiplicand, multiplier, accumulator));
    }
  }
  /** ARM long multiply: UMULL, UMLAL, SMULL, SMLAL */
  #armMultiplyLong(instr) {
    const isSigned = bit(instr, 22) === 1;
    const accumulate = bit(instr, 21) === 1;
    const setFlags = bit(instr, 20) === 1;
    const rdHi = bits(instr, 19, 16);
    const rdLo = bits(instr, 15, 12);
    const multiplicand = this.registers[instr & 15];
    const multiplier = this.registers[bits(instr, 11, 8)];
    const accLo = accumulate ? this.registers[rdLo] : 0;
    const accHi = accumulate ? this.registers[rdHi] : 0;
    this.#chargeInternal(multiplierCycles(multiplier, isSigned) + (accumulate ? 2 : 1));
    const product = isSigned ? BigInt(multiplicand | 0) * BigInt(multiplier | 0) : BigInt(multiplicand >>> 0) * BigInt(multiplier >>> 0);
    const sum = product + (BigInt(accHi >>> 0) << 32n | BigInt(accLo >>> 0));
    const resultLo = Number(sum & 0xffffffffn) >>> 0;
    const resultHi = Number(sum >> 32n & 0xffffffffn) >>> 0;
    this.registers[rdLo] = resultLo;
    this.registers[rdHi] = resultHi;
    if (setFlags) {
      this.setN((resultHi & 2147483648) !== 0);
      this.setZ(resultHi === 0 && resultLo === 0);
      this.setC(multiplyLongCarry(multiplicand, multiplier, accLo, accHi, isSigned));
    }
  }
  // ─── ARM Swap ────────────────────────────────────────────────────
  /** ARM SWP/SWPB: atomic swap */
  #armSwap(instr) {
    const byteMode = bit(instr, 22) === 1;
    const rn = bits(instr, 19, 16);
    const rd = bits(instr, 15, 12);
    const rm = instr & 15;
    const address = this.registers[rn];
    const width = byteMode ? 1 : 4;
    this.#chargeAccess(address, width, false);
    this.#chargeAccess(address, width, false);
    this.#chargeInternal(1);
    if (byteMode) {
      const temp = this.memory.read8(address);
      this.memory.write8(address, this.registers[rm] & 255);
      this.registers[rd] = temp;
    } else {
      const temp = this.#loadWord(address);
      this.memory.write32(address, this.registers[rm]);
      this.registers[rd] = temp;
    }
  }
  // ─── ARM Branch Exchange ─────────────────────────────────────────
  /** ARM BX: branch and exchange instruction set */
  #armBx(instr) {
    const rm = instr & 15;
    const target = this.registers[rm];
    if (isSentinel(target)) {
      this.#halted = true;
      return;
    }
    this.setT((target & 1) !== 0);
    this.#branchTo(target);
  }
  // ─── ARM Branch ──────────────────────────────────────────────────
  /** ARM B/BL: branch (with optional link) */
  #armBranch(instr, instrAddr) {
    const link = bit(instr, 24) === 1;
    const offset = signExtend(instr & 16777215, 24) << 2;
    if (link) {
      this.registers[LR] = instrAddr + 4 >>> 0;
    }
    this.#branchTo(this.registers[PC] + 4 + offset);
  }
  // ─── ARM Single Data Transfer (LDR/STR) ─────────────────────────
  /** ARM LDR/STR with immediate offset */
  #armSingleDataTransferImm(instr) {
    this.#armSingleDataTransfer(instr, instr & 4095);
  }
  /** ARM LDR/STR with register offset */
  #armSingleDataTransferReg(instr) {
    const rm = instr & 15;
    const shiftType = bits(instr, 6, 5);
    const shiftAmount = bits(instr, 11, 7);
    let offset;
    const rmVal = this.registers[rm];
    switch (shiftType) {
      case 0:
        offset = shiftAmount === 0 ? rmVal : rmVal << shiftAmount >>> 0;
        break;
      case 1:
        offset = shiftAmount === 0 ? 0 : rmVal >>> shiftAmount;
        break;
      case 2:
        offset = shiftAmount === 0 ? isNegative(rmVal) ? 4294967295 : 0 : (rmVal | 0) >> shiftAmount;
        break;
      case 3:
        if (shiftAmount === 0) {
          offset = ((this.getC() ? 2147483648 : 0) | rmVal >>> 1) >>> 0;
        } else {
          offset = (rmVal >>> shiftAmount | rmVal << 32 - shiftAmount) >>> 0;
        }
        break;
      default:
        offset = rmVal;
    }
    this.#armSingleDataTransfer(instr, offset);
  }
  /** LDR/STR/LDRB/STRB once the offset is known. */
  #armSingleDataTransfer(instr, offset) {
    const pre = bit(instr, 24) === 1;
    const up = bit(instr, 23) === 1;
    const byteMode = bit(instr, 22) === 1;
    const writeback = !pre || bit(instr, 21) === 1;
    const load = bit(instr, 20) === 1;
    const rn = bits(instr, 19, 16);
    const rd = bits(instr, 15, 12);
    const base = rn === PC ? this.registers[PC] + 4 >>> 0 : this.registers[rn];
    const indexed = (up ? base + offset : base - offset) >>> 0;
    const address = pre ? indexed : base;
    if (load) {
      this.#chargeLoad(address, byteMode ? 1 : 4);
      const value = byteMode ? this.memory.read8(address) : this.#loadWord(address);
      if (writeback) {
        this.registers[rn] = indexed;
      }
      this.#writeLoaded(rd, value);
    } else {
      const value = rd === PC ? this.registers[PC] + 8 >>> 0 : this.registers[rd];
      this.#chargeStore(address, byteMode ? 1 : 4);
      if (byteMode) {
        this.memory.write8(address, value & 255);
      } else {
        this.memory.write32(address, value);
      }
      if (writeback) {
        this.registers[rn] = indexed;
      }
    }
  }
  // ─── ARM Halfword / Signed Transfer ──────────────────────────────
  /** ARM LDRH/STRH/LDRSB/LDRSH */
  #armHalfwordTransfer(instr) {
    const pre = bit(instr, 24) === 1;
    const up = bit(instr, 23) === 1;
    const immOffset = bit(instr, 22) === 1;
    const writeback = !pre || bit(instr, 21) === 1;
    const load = bit(instr, 20) === 1;
    const rn = bits(instr, 19, 16);
    const rd = bits(instr, 15, 12);
    const sh = bits(instr, 6, 5);
    const offset = immOffset ? instr >>> 4 & 240 | instr & 15 : this.registers[instr & 15];
    const base = rn === PC ? this.registers[PC] + 4 >>> 0 : this.registers[rn];
    const indexed = (up ? base + offset : base - offset) >>> 0;
    const address = pre ? indexed : base;
    if (load) {
      this.#chargeLoad(address, sh === 2 ? 1 : 2);
      let value;
      switch (sh) {
        case 1:
          value = this.#loadHalfword(address);
          break;
        case 2:
          value = signExtend(this.memory.read8(address), 8) >>> 0;
          break;
        default:
          value = this.#loadSignedHalfword(address);
          break;
      }
      if (writeback) {
        this.registers[rn] = indexed;
      }
      this.#writeLoaded(rd, value);
    } else {
      if (sh === 1) {
        const value = rd === PC ? this.registers[PC] + 8 >>> 0 : this.registers[rd];
        this.#chargeStore(address, 2);
        this.memory.write16(address, value & 65535);
      }
      if (writeback) {
        this.registers[rn] = indexed;
      }
    }
  }
  // ─── ARM Block Data Transfer (LDM/STM) ───────────────────────────
  /** ARM LDM/STM */
  #armBlockDataTransfer(instr) {
    const pre = bit(instr, 24) === 1;
    const up = bit(instr, 23) === 1;
    const sBit = bit(instr, 22) === 1;
    const writeback = bit(instr, 21) === 1;
    const load = bit(instr, 20) === 1;
    const rn = bits(instr, 19, 16);
    const rlist = instr & 65535;
    this.#blockTransfer(rn, rlist, load, pre, up, writeback, sBit, this.registers[PC] + 8 >>> 0);
  }
  /**
   * The block transfer shared by ARM LDM/STM and Thumb PUSH/POP/LDMIA/STMIA (GBATEK "ARM.11 Block
   * Data Transfer", "THUMB.14", "THUMB.15"):
   * - Registers go lowest first to the lowest address. An empty list transfers R15 alone and
   *   moves the base by 0x40 (ARMv4).
   * - STM writes the base back after its first transfer, so a base that is not the first entry
   *   is stored as the new value. LDM writes it back before loading, so a loaded base wins.
   * - With the S bit, an LDM that loads R15 also restores the CPSR from the SPSR; any other S-bit
   *   transfer uses the User bank registers whatever the current mode.
   */
  #blockTransfer(rn, rlist, load, pre, up, writeback, sBit, storedPc) {
    let list = rlist;
    let span = 0;
    for (let i = 0; i < 16; i++) {
      if (list & 1 << i) {
        span += 4;
      }
    }
    if (list === 0) {
      list = 1 << PC;
      span = 64;
    }
    const base = this.registers[rn];
    const newBase = (up ? base + span : base - span) >>> 0;
    let address = (up ? pre ? base + 4 : base : pre ? base - span : base - span + 4) >>> 0;
    const loadsPc = load && (list & 1 << PC) !== 0;
    const userBank = sBit && !loadsPc;
    const firstAddress = address;
    if (load) {
      if (writeback) {
        this.registers[rn] = newBase;
      }
      let pcValue = 0;
      for (let i = 0; i < 16; i++) {
        if (list & 1 << i) {
          this.#chargeAccess(address, 4, address !== firstAddress);
          const value = this.memory.read32(address);
          if (i === PC) {
            pcValue = value;
          } else if (userBank) {
            this.#writeUserRegister(i, value);
          } else {
            this.registers[i] = value;
          }
          address = address + 4 >>> 0;
        }
      }
      this.#chargeInternal(1);
      if (loadsPc) {
        if (sBit) {
          this.#restoreCpsrFromSpsr();
        }
        if (isSentinel(pcValue)) {
          this.#halted = true;
          this.registers[PC] = pcValue;
        } else {
          this.#branchTo(pcValue);
        }
      }
    } else {
      let first = true;
      for (let i = 0; i < 16; i++) {
        if (list & 1 << i) {
          let value;
          if (i === PC) {
            value = storedPc;
          } else {
            value = userBank ? this.#readUserRegister(i) : this.registers[i];
          }
          this.#chargeAccess(address, 4, !first);
          this.memory.write32(address, value);
          address = address + 4 >>> 0;
          if (first && writeback) {
            this.registers[rn] = newBase;
          }
          first = false;
        }
      }
    }
  }
  // ─── ARM MRS/MSR ─────────────────────────────────────────────────
  /** MRS: Move PSR to register */
  #armMrs(instr) {
    const useSPSR = bit(instr, 22) === 1;
    const rd = bits(instr, 15, 12);
    this.registers[rd] = useSPSR ? this.getSPSR() : this.cpsr;
  }
  /** MSR (register): Move register to PSR */
  #armMsrReg(instr) {
    const useSPSR = bit(instr, 22) === 1;
    const rm = instr & 15;
    const value = this.registers[rm];
    this.#writePsr(value, useSPSR, bits(instr, 19, 16));
  }
  /** MSR (immediate): Move immediate to PSR */
  #armMsrImm(instr) {
    const useSPSR = bit(instr, 22) === 1;
    const imm8 = instr & 255;
    const rotate = (instr >>> 8 & 15) * 2;
    let value;
    if (rotate === 0) {
      value = imm8;
    } else {
      value = (imm8 >>> rotate | imm8 << 32 - rotate) >>> 0;
    }
    this.#writePsr(value, useSPSR, bits(instr, 19, 16));
  }
  /**
   * Write to a PSR through MSR's field mask. ARMv4T implements the flags (bits 31-28) and the
   * control byte (bits 7-0); the bits between read as zero. User mode writes the flags only
   * (GBATEK "ARM.6 PSR Transfer"; mGBA MSR: PSR_USER_MASK, PSR_PRIV_MASK under `privilegeMode !=
   * MODE_USER`).
   */
  #writePsr(value, useSPSR, fieldMask) {
    let mask = 0;
    if (fieldMask & 8) {
      mask |= PSR_FLAGS_MASK;
    }
    if (fieldMask & 1 && this.getMode() !== MODE_USR) {
      mask |= PSR_CONTROL_MASK;
    }
    if (useSPSR) {
      this.setSPSR((this.getSPSR() & ~mask | value & mask) >>> 0);
      return;
    }
    const newCpsr = (this.cpsr & ~mask | value & mask) >>> 0;
    this.switchMode(newCpsr & CPSR_MODE_MASK);
    this.cpsr = newCpsr;
  }
  // ─── Software Interrupt ──────────────────────────────────────────
  /**
   * SWI: an HLE handler runs the call in place of the BIOS code at the 0x08 vector and returns the
   * cycles that code takes. The branch back refills the pipeline at the return address, as the
   * BIOS's `movs pc, lr` does on hardware, so code the call wrote right after the SWI runs next.
   * A call the handler leaves to the BIOS code (it returns null) takes the exception into it.
   */
  #softwareInterrupt(swiNumber) {
    const cycles = this.#swiHandler ? this.#swiHandler(this, swiNumber) : 0;
    if (cycles === null) {
      this.#enterSwi();
      return;
    }
    this.#chargeInternal(cycles);
    if (!this.#halted) {
      this.#branchTo(this.registers[PC]);
    }
  }
  // ─── ARM SWI ─────────────────────────────────────────────────────
  /** ARM Software Interrupt */
  #armSwi(instr) {
    const swiNumber = instr >>> 16 & 255;
    this.#softwareInterrupt(swiNumber);
  }
};

// node_modules/@gba-kit/gba-emulator/dist/types.js
var CPU_FREQ = 16777216;
var CYCLES_PER_SCANLINE = 1232;
var VISIBLE_SCANLINES = 160;
var VBLANK_SCANLINES = 68;
var TOTAL_SCANLINES = VISIBLE_SCANLINES + VBLANK_SCANLINES;
var CYCLES_PER_FRAME = CYCLES_PER_SCANLINE * TOTAL_SCANLINES;
var HBLANK_START_CYCLE = 1006;
var DISPCNT_LATCH_CYCLE = 40;
var FRAME_RATE = CPU_FREQ / CYCLES_PER_FRAME;
var BOOT_STACK_POINTERS = [
  [18, 50364320],
  // IRQ
  [19, 50364384],
  // SVC
  [31, 50364160]
  // SYS — the user stack
];
var BIOS_IRQ_STUB_PUSH = 3912060943;
var BIOS_LATCH_AFTER_BOOT = 3777622016;
var BIOS_LATCH_AFTER_SWI = 3818921988;
var BIOS_LATCH_AFTER_IRQ = 3848192002;
var BIOS_IRQ_STUB = {
  mode: 18,
  // IRQ
  lrOffset: slotOf(14, BIOS_IRQ_STUB_PUSH & 65535) * 4
};
function slotOf(reg, list) {
  let slot = 0;
  for (let r = 0; r < reg; r++) {
    if (list & 1 << r) {
      slot++;
    }
  }
  return slot;
}
var SCREEN_WIDTH = 240;
var SCREEN_HEIGHT = 160;
var EventId;
(function(EventId2) {
  EventId2[EventId2["HBlank"] = 0] = "HBlank";
  EventId2[EventId2["HBlankEnd"] = 1] = "HBlankEnd";
  EventId2[EventId2["VBlank"] = 2] = "VBlank";
  EventId2[EventId2["VBlankEnd"] = 3] = "VBlankEnd";
  EventId2[EventId2["Timer0Overflow"] = 4] = "Timer0Overflow";
  EventId2[EventId2["Timer1Overflow"] = 5] = "Timer1Overflow";
  EventId2[EventId2["Timer2Overflow"] = 6] = "Timer2Overflow";
  EventId2[EventId2["Timer3Overflow"] = 7] = "Timer3Overflow";
  EventId2[EventId2["Dma0"] = 8] = "Dma0";
  EventId2[EventId2["Dma1"] = 9] = "Dma1";
  EventId2[EventId2["Dma2"] = 10] = "Dma2";
  EventId2[EventId2["Dma3"] = 11] = "Dma3";
  EventId2[EventId2["Irq"] = 12] = "Irq";
  EventId2[EventId2["Serial"] = 13] = "Serial";
  EventId2[EventId2["DispcntLatch"] = 14] = "DispcntLatch";
  EventId2[EventId2["ImeLine"] = 15] = "ImeLine";
  EventId2[EventId2["DmaResume"] = 16] = "DmaResume";
  EventId2[EventId2["Count"] = 17] = "Count";
})(EventId || (EventId = {}));
var IrqFlag;
(function(IrqFlag2) {
  IrqFlag2[IrqFlag2["VBlank"] = 1] = "VBlank";
  IrqFlag2[IrqFlag2["HBlank"] = 2] = "HBlank";
  IrqFlag2[IrqFlag2["VCount"] = 4] = "VCount";
  IrqFlag2[IrqFlag2["Timer0"] = 8] = "Timer0";
  IrqFlag2[IrqFlag2["Timer1"] = 16] = "Timer1";
  IrqFlag2[IrqFlag2["Timer2"] = 32] = "Timer2";
  IrqFlag2[IrqFlag2["Timer3"] = 64] = "Timer3";
  IrqFlag2[IrqFlag2["Serial"] = 128] = "Serial";
  IrqFlag2[IrqFlag2["Dma0"] = 256] = "Dma0";
  IrqFlag2[IrqFlag2["Dma1"] = 512] = "Dma1";
  IrqFlag2[IrqFlag2["Dma2"] = 1024] = "Dma2";
  IrqFlag2[IrqFlag2["Dma3"] = 2048] = "Dma3";
  IrqFlag2[IrqFlag2["Keypad"] = 4096] = "Keypad";
  IrqFlag2[IrqFlag2["GamePak"] = 8192] = "GamePak";
})(IrqFlag || (IrqFlag = {}));
var DmaStartTiming;
(function(DmaStartTiming2) {
  DmaStartTiming2[DmaStartTiming2["Immediately"] = 0] = "Immediately";
  DmaStartTiming2[DmaStartTiming2["VBlank"] = 1] = "VBlank";
  DmaStartTiming2[DmaStartTiming2["HBlank"] = 2] = "HBlank";
  DmaStartTiming2[DmaStartTiming2["Special"] = 3] = "Special";
})(DmaStartTiming || (DmaStartTiming = {}));
var DmaAddrControl;
(function(DmaAddrControl2) {
  DmaAddrControl2[DmaAddrControl2["Increment"] = 0] = "Increment";
  DmaAddrControl2[DmaAddrControl2["Decrement"] = 1] = "Decrement";
  DmaAddrControl2[DmaAddrControl2["Fixed"] = 2] = "Fixed";
  DmaAddrControl2[DmaAddrControl2["IncrementReload"] = 3] = "IncrementReload";
})(DmaAddrControl || (DmaAddrControl = {}));
var TIMER_PRESCALERS = [1, 64, 256, 1024];
var GbaButton;
(function(GbaButton2) {
  GbaButton2[GbaButton2["A"] = 0] = "A";
  GbaButton2[GbaButton2["B"] = 1] = "B";
  GbaButton2[GbaButton2["Select"] = 2] = "Select";
  GbaButton2[GbaButton2["Start"] = 3] = "Start";
  GbaButton2[GbaButton2["Right"] = 4] = "Right";
  GbaButton2[GbaButton2["Left"] = 5] = "Left";
  GbaButton2[GbaButton2["Up"] = 6] = "Up";
  GbaButton2[GbaButton2["Down"] = 7] = "Down";
  GbaButton2[GbaButton2["R"] = 8] = "R";
  GbaButton2[GbaButton2["L"] = 9] = "L";
})(GbaButton || (GbaButton = {}));
var MMIO = {
  // Display
  DISPCNT: 67108864,
  DISPSTAT: 67108868,
  VCOUNT: 67108870,
  BG0CNT: 67108872,
  BG1CNT: 67108874,
  BG2CNT: 67108876,
  BG3CNT: 67108878,
  BG0HOFS: 67108880,
  BG0VOFS: 67108882,
  BG1HOFS: 67108884,
  BG1VOFS: 67108886,
  BG2HOFS: 67108888,
  BG2VOFS: 67108890,
  BG2PA: 67108896,
  BG2PB: 67108898,
  BG2PC: 67108900,
  BG2PD: 67108902,
  BG2X: 67108904,
  BG2Y: 67108908,
  BG3PA: 67108912,
  BG3PB: 67108914,
  BG3PC: 67108916,
  BG3PD: 67108918,
  BG3X: 67108920,
  BG3Y: 67108924,
  WIN0H: 67108928,
  WIN1H: 67108930,
  WIN0V: 67108932,
  WIN1V: 67108934,
  WININ: 67108936,
  WINOUT: 67108938,
  MOSAIC: 67108940,
  BLDCNT: 67108944,
  BLDALPHA: 67108946,
  BLDY: 67108948,
  // Sound
  SOUND3CNT_L: 67108976,
  SOUNDCNT_L: 67108992,
  SOUNDCNT_H: 67108994,
  SOUNDCNT_X: 67108996,
  SOUNDBIAS: 67109e3,
  WAVE_RAM: 67109008,
  FIFO_A: 67109024,
  FIFO_B: 67109028,
  // DMA
  DMA0SAD: 67109040,
  DMA0DAD: 67109044,
  DMA0CNT_L: 67109048,
  DMA0CNT_H: 67109050,
  DMA1SAD: 67109052,
  DMA1DAD: 67109056,
  DMA1CNT_L: 67109060,
  DMA1CNT_H: 67109062,
  DMA2SAD: 67109064,
  DMA2DAD: 67109068,
  DMA2CNT_L: 67109072,
  DMA2CNT_H: 67109074,
  DMA3SAD: 67109076,
  DMA3DAD: 67109080,
  DMA3CNT_L: 67109084,
  DMA3CNT_H: 67109086,
  // Timers
  TM0CNT_L: 67109120,
  TM0CNT_H: 67109122,
  TM1CNT_L: 67109124,
  TM1CNT_H: 67109126,
  TM2CNT_L: 67109128,
  TM2CNT_H: 67109130,
  TM3CNT_L: 67109132,
  TM3CNT_H: 67109134,
  // Serial
  SIODATA32: 67109152,
  SIOCNT: 67109160,
  SIODATA8: 67109162,
  // Input
  KEYINPUT: 67109168,
  KEYCNT: 67109170,
  // Serial, continued
  RCNT: 67109172,
  JOYCNT: 67109184,
  JOY_RECV: 67109200,
  JOY_TRANS: 67109204,
  // Interrupts
  IE: 67109376,
  IF: 67109378,
  WAITCNT: 67109380,
  IME: 67109384,
  // GBA-internal
  POSTFLG: 67109632,
  HALTCNT: 67109633
};

// node_modules/@gba-kit/gba-emulator/dist/apu/direct-sound.js
var FIFO_CAPACITY = 32;
var DirectSoundChannel = class {
  /** Circular buffer backing the FIFO */
  #buffer = new Int8Array(FIFO_CAPACITY);
  /** Read index into the circular buffer */
  #readIndex = 0;
  /** Write index into the circular buffer */
  #writeIndex = 0;
  /** Number of bytes currently in the FIFO */
  #size = 0;
  /** The 32-bit word last written to the FIFO register, which narrower writes merge into */
  #latch = 0;
  /** Current output sample (signed 8-bit, range -128..127) */
  currentSample = 0;
  /** Whether this channel is enabled (left) */
  enableLeft = false;
  /** Whether this channel is enabled (right) */
  enableRight = false;
  /** Volume: false = 50%, true = 100% */
  fullVolume = false;
  /** Which timer drives this channel (0 or 1) */
  timerSelect = 0;
  /**
   * Write `bytes` (1, 2 or 4) bytes of `value` at byte `offset` of the FIFO register, then
   * push the latch's 4 bytes into the FIFO, byte 0 first, as far as it has room.
   */
  writeFifo(offset, value, bytes) {
    const shift = (offset & 3) * 8;
    const mask = bytes === 4 ? 4294967295 : (1 << bytes * 8) - 1 << shift;
    this.#latch = (this.#latch & ~mask | value << shift & mask) >>> 0;
    for (let i = 0; i < 4; i++) {
      if (this.#size < FIFO_CAPACITY) {
        this.#buffer[this.#writeIndex] = this.#latch >> i * 8 << 24 >> 24;
        this.#writeIndex = this.#writeIndex + 1 & FIFO_CAPACITY - 1;
        this.#size++;
      }
    }
  }
  /** Pop the next sample from the FIFO (called on timer overflow) */
  popSample() {
    if (this.#size > 0) {
      this.currentSample = this.#buffer[this.#readIndex];
      this.#readIndex = this.#readIndex + 1 & FIFO_CAPACITY - 1;
      this.#size--;
    } else {
      this.currentSample = 0;
    }
  }
  /** Returns true if the FIFO needs a DMA refill (<= 16 bytes remaining) */
  needsRefill() {
    return this.#size <= 16;
  }
  /** Get current FIFO size */
  get size() {
    return this.#size;
  }
  /** Clear the FIFO */
  resetFifo() {
    this.#readIndex = 0;
    this.#writeIndex = 0;
    this.#size = 0;
    this.currentSample = 0;
    this.#buffer.fill(0);
  }
  /** Serialize to a plain snapshot. */
  serialize() {
    return {
      buffer: new Int8Array(this.#buffer),
      readIndex: this.#readIndex,
      writeIndex: this.#writeIndex,
      size: this.#size,
      latch: this.#latch,
      currentSample: this.currentSample,
      enableLeft: this.enableLeft,
      enableRight: this.enableRight,
      fullVolume: this.fullVolume,
      timerSelect: this.timerSelect
    };
  }
  /** Restore from a snapshot. */
  deserialize(snap) {
    this.#buffer.set(snap.buffer);
    this.#readIndex = snap.readIndex;
    this.#writeIndex = snap.writeIndex;
    this.#size = snap.size;
    this.#latch = snap.latch ?? 0;
    this.currentSample = snap.currentSample;
    this.enableLeft = snap.enableLeft;
    this.enableRight = snap.enableRight;
    this.fullVolume = snap.fullVolume;
    this.timerSelect = snap.timerSelect;
  }
  /** Full reset */
  reset() {
    this.resetFifo();
    this.#latch = 0;
    this.enableLeft = false;
    this.enableRight = false;
    this.fullVolume = false;
    this.timerSelect = 0;
  }
};

// node_modules/@gba-kit/gba-emulator/dist/apu/psg.js
var DUTY_TABLE = [
  [0, 0, 0, 0, 0, 0, 0, 1],
  // 12.5%
  [1, 0, 0, 0, 0, 0, 0, 1],
  // 25%
  [1, 0, 0, 0, 0, 1, 1, 1],
  // 50%
  [0, 1, 1, 1, 1, 1, 1, 0]
  // 75%
];
var WAVE_VOLUME_SHIFT = [4, 0, 1, 2];
function squareStepCycles(frequency) {
  return 16 * (2048 - frequency);
}
function waveStepCycles(frequency) {
  return 8 * (2048 - frequency);
}
function noiseStepCycles(divisorCode, clockShift) {
  return (divisorCode === 0 ? 32 : 64 * divisorCode) << clockShift;
}
var FRAME_SEQUENCER_PERIOD = CPU_FREQ / 512;
var PsgChannel1 = class {
  // Sweep
  sweepPeriod = 0;
  sweepNegate = false;
  sweepShift = 0;
  #sweepTimer = 0;
  #sweepEnabled = false;
  #sweepShadowFreq = 0;
  // Duty / Length
  duty = 0;
  lengthCounter = 0;
  lengthEnabled = false;
  // Envelope
  envelopeInitialVolume = 0;
  envelopeDirection = 0;
  // 0 = decrease, 1 = increase
  envelopePeriod = 0;
  #envelopeTimer = 0;
  #volume = 0;
  // Frequency / Control
  frequency = 0;
  #frequencyTimer = 0;
  #dutyPosition = 0;
  // State
  enabled = false;
  #dacEnabled = false;
  /** Current output sample (0-15) */
  get output() {
    if (!this.enabled || !this.#dacEnabled) {
      return 0;
    }
    return DUTY_TABLE[this.duty][this.#dutyPosition] * this.#volume;
  }
  /** Write NR10 (SOUND1CNT_L, 0x60): sweep */
  writeSweep(value) {
    this.sweepShift = value & 7;
    this.sweepNegate = (value & 8) !== 0;
    this.sweepPeriod = value >> 4 & 7;
  }
  /** Read NR10 */
  readSweep() {
    return this.sweepShift | (this.sweepNegate ? 8 : 0) | this.sweepPeriod << 4;
  }
  /** Write NR11 (0x62): length and duty */
  writeLengthDuty(value) {
    this.lengthCounter = 64 - (value & 63);
    this.duty = value >> 6 & 3;
  }
  /** Read NR11: the duty is readable, the length is write-only */
  readLengthDuty() {
    return this.duty << 6;
  }
  /** Write NR12 (0x63): envelope. A zero volume with a decreasing envelope turns the DAC off. */
  writeEnvelope(value) {
    this.envelopePeriod = value & 7;
    this.envelopeDirection = value >> 3 & 1;
    this.envelopeInitialVolume = value >> 4 & 15;
    this.#dacEnabled = (value & 248) !== 0;
    if (!this.#dacEnabled) {
      this.enabled = false;
    }
  }
  /** Read NR12 */
  readEnvelope() {
    return this.envelopePeriod | this.envelopeDirection << 3 | this.envelopeInitialVolume << 4;
  }
  /** Write NR13 (0x64): frequency bits 0-7 */
  writeFrequencyLow(value) {
    this.frequency = this.frequency & 1792 | value & 255;
  }
  /** Write NR14 (0x65): frequency bits 8-10, length enable, and restart (bit 7) */
  writeFrequencyHigh(value) {
    this.frequency = this.frequency & 255 | (value & 7) << 8;
    this.lengthEnabled = (value & 64) !== 0;
    if (value & 128) {
      this.#trigger();
    }
  }
  /** Read NR14: only the length enable (bit 6) is readable */
  readFrequencyHigh() {
    return this.lengthEnabled ? 64 : 0;
  }
  /** Trigger the channel (restart) */
  #trigger() {
    this.enabled = true;
    if (this.lengthCounter === 0) {
      this.lengthCounter = 64;
    }
    this.#frequencyTimer = squareStepCycles(this.frequency);
    this.#volume = this.envelopeInitialVolume;
    this.#envelopeTimer = this.envelopePeriod;
    this.#sweepShadowFreq = this.frequency;
    this.#sweepTimer = this.sweepPeriod || 8;
    this.#sweepEnabled = this.sweepPeriod !== 0 || this.sweepShift !== 0;
    if (this.sweepShift !== 0) {
      const newFreq = this.#calcSweepFreq();
      if (newFreq > 2047) {
        this.enabled = false;
      }
    }
    if (!this.#dacEnabled) {
      this.enabled = false;
    }
  }
  #calcSweepFreq() {
    let newFreq = this.#sweepShadowFreq >> this.sweepShift;
    if (this.sweepNegate) {
      newFreq = this.#sweepShadowFreq - newFreq;
    } else {
      newFreq = this.#sweepShadowFreq + newFreq;
    }
    return newFreq;
  }
  /** Advance the frequency timer by the given number of CPU cycles */
  clockTimer(cycles) {
    this.#frequencyTimer -= cycles;
    while (this.#frequencyTimer <= 0) {
      this.#frequencyTimer += squareStepCycles(this.frequency);
      this.#dutyPosition = this.#dutyPosition + 1 & 7;
    }
  }
  /** Clock sweep (128 Hz — frame sequencer steps 2, 6) */
  clockSweep() {
    if (this.#sweepTimer > 0) {
      this.#sweepTimer--;
    }
    if (this.#sweepTimer === 0) {
      this.#sweepTimer = this.sweepPeriod || 8;
      if (this.#sweepEnabled && this.sweepPeriod > 0) {
        const newFreq = this.#calcSweepFreq();
        if (newFreq <= 2047 && this.sweepShift > 0) {
          this.frequency = newFreq;
          this.#sweepShadowFreq = newFreq;
          if (this.#calcSweepFreq() > 2047) {
            this.enabled = false;
          }
        }
        if (newFreq > 2047) {
          this.enabled = false;
        }
      }
    }
  }
  /** Clock length counter (256 Hz — frame sequencer steps 0, 2, 4, 6) */
  clockLength() {
    if (this.lengthEnabled && this.lengthCounter > 0) {
      this.lengthCounter--;
      if (this.lengthCounter === 0) {
        this.enabled = false;
      }
    }
  }
  /** Clock envelope (64 Hz — frame sequencer step 7) */
  clockEnvelope() {
    if (this.envelopePeriod === 0) {
      return;
    }
    if (this.#envelopeTimer > 0) {
      this.#envelopeTimer--;
    }
    if (this.#envelopeTimer === 0) {
      this.#envelopeTimer = this.envelopePeriod;
      if (this.envelopeDirection === 1 && this.#volume < 15) {
        this.#volume++;
      } else if (this.envelopeDirection === 0 && this.#volume > 0) {
        this.#volume--;
      }
    }
  }
  serialize() {
    return {
      sweepPeriod: this.sweepPeriod,
      sweepNegate: this.sweepNegate,
      sweepShift: this.sweepShift,
      sweepTimer: this.#sweepTimer,
      sweepEnabled: this.#sweepEnabled,
      sweepShadowFreq: this.#sweepShadowFreq,
      duty: this.duty,
      lengthCounter: this.lengthCounter,
      lengthEnabled: this.lengthEnabled,
      envelopeInitialVolume: this.envelopeInitialVolume,
      envelopeDirection: this.envelopeDirection,
      envelopePeriod: this.envelopePeriod,
      envelopeTimer: this.#envelopeTimer,
      volume: this.#volume,
      frequency: this.frequency,
      frequencyTimer: this.#frequencyTimer,
      dutyPosition: this.#dutyPosition,
      enabled: this.enabled,
      dacEnabled: this.#dacEnabled
    };
  }
  deserialize(s) {
    this.sweepPeriod = s.sweepPeriod;
    this.sweepNegate = s.sweepNegate;
    this.sweepShift = s.sweepShift;
    this.#sweepTimer = s.sweepTimer;
    this.#sweepEnabled = s.sweepEnabled;
    this.#sweepShadowFreq = s.sweepShadowFreq;
    this.duty = s.duty;
    this.lengthCounter = s.lengthCounter;
    this.lengthEnabled = s.lengthEnabled;
    this.envelopeInitialVolume = s.envelopeInitialVolume;
    this.envelopeDirection = s.envelopeDirection;
    this.envelopePeriod = s.envelopePeriod;
    this.#envelopeTimer = s.envelopeTimer;
    this.#volume = s.volume;
    this.frequency = s.frequency;
    this.#frequencyTimer = s.frequencyTimer;
    this.#dutyPosition = s.dutyPosition;
    this.enabled = s.enabled;
    this.#dacEnabled = s.dacEnabled;
  }
  reset() {
    this.sweepPeriod = 0;
    this.sweepNegate = false;
    this.sweepShift = 0;
    this.#sweepTimer = 0;
    this.#sweepEnabled = false;
    this.#sweepShadowFreq = 0;
    this.duty = 0;
    this.lengthCounter = 0;
    this.lengthEnabled = false;
    this.envelopeInitialVolume = 0;
    this.envelopeDirection = 0;
    this.envelopePeriod = 0;
    this.#envelopeTimer = 0;
    this.#volume = 0;
    this.frequency = 0;
    this.#frequencyTimer = 0;
    this.#dutyPosition = 0;
    this.enabled = false;
    this.#dacEnabled = false;
  }
};
var PsgChannel2 = class {
  duty = 0;
  lengthCounter = 0;
  lengthEnabled = false;
  envelopeInitialVolume = 0;
  envelopeDirection = 0;
  envelopePeriod = 0;
  #envelopeTimer = 0;
  #volume = 0;
  frequency = 0;
  #frequencyTimer = 0;
  #dutyPosition = 0;
  enabled = false;
  #dacEnabled = false;
  get output() {
    if (!this.enabled || !this.#dacEnabled) {
      return 0;
    }
    return DUTY_TABLE[this.duty][this.#dutyPosition] * this.#volume;
  }
  /** Write NR21 (SOUND2CNT_L low byte, 0x68): length and duty */
  writeLengthDuty(value) {
    this.lengthCounter = 64 - (value & 63);
    this.duty = value >> 6 & 3;
  }
  /** Read NR21: the duty is readable, the length is write-only */
  readLengthDuty() {
    return this.duty << 6;
  }
  /** Write NR22 (0x69): envelope. A zero volume with a decreasing envelope turns the DAC off. */
  writeEnvelope(value) {
    this.envelopePeriod = value & 7;
    this.envelopeDirection = value >> 3 & 1;
    this.envelopeInitialVolume = value >> 4 & 15;
    this.#dacEnabled = (value & 248) !== 0;
    if (!this.#dacEnabled) {
      this.enabled = false;
    }
  }
  /** Read NR22 */
  readEnvelope() {
    return this.envelopePeriod | this.envelopeDirection << 3 | this.envelopeInitialVolume << 4;
  }
  /** Write NR23 (SOUND2CNT_H low byte, 0x6C): frequency bits 0-7 */
  writeFrequencyLow(value) {
    this.frequency = this.frequency & 1792 | value & 255;
  }
  /** Write NR24 (0x6D): frequency bits 8-10, length enable, and restart (bit 7) */
  writeFrequencyHigh(value) {
    this.frequency = this.frequency & 255 | (value & 7) << 8;
    this.lengthEnabled = (value & 64) !== 0;
    if (value & 128) {
      this.#trigger();
    }
  }
  /** Read NR24: only the length enable (bit 6) is readable */
  readFrequencyHigh() {
    return this.lengthEnabled ? 64 : 0;
  }
  #trigger() {
    this.enabled = true;
    if (this.lengthCounter === 0) {
      this.lengthCounter = 64;
    }
    this.#frequencyTimer = squareStepCycles(this.frequency);
    this.#volume = this.envelopeInitialVolume;
    this.#envelopeTimer = this.envelopePeriod;
    if (!this.#dacEnabled) {
      this.enabled = false;
    }
  }
  /** Advance the frequency timer by the given number of CPU cycles */
  clockTimer(cycles) {
    this.#frequencyTimer -= cycles;
    while (this.#frequencyTimer <= 0) {
      this.#frequencyTimer += squareStepCycles(this.frequency);
      this.#dutyPosition = this.#dutyPosition + 1 & 7;
    }
  }
  clockLength() {
    if (this.lengthEnabled && this.lengthCounter > 0) {
      this.lengthCounter--;
      if (this.lengthCounter === 0) {
        this.enabled = false;
      }
    }
  }
  clockEnvelope() {
    if (this.envelopePeriod === 0) {
      return;
    }
    if (this.#envelopeTimer > 0) {
      this.#envelopeTimer--;
    }
    if (this.#envelopeTimer === 0) {
      this.#envelopeTimer = this.envelopePeriod;
      if (this.envelopeDirection === 1 && this.#volume < 15) {
        this.#volume++;
      } else if (this.envelopeDirection === 0 && this.#volume > 0) {
        this.#volume--;
      }
    }
  }
  serialize() {
    return {
      duty: this.duty,
      lengthCounter: this.lengthCounter,
      lengthEnabled: this.lengthEnabled,
      envelopeInitialVolume: this.envelopeInitialVolume,
      envelopeDirection: this.envelopeDirection,
      envelopePeriod: this.envelopePeriod,
      envelopeTimer: this.#envelopeTimer,
      volume: this.#volume,
      frequency: this.frequency,
      frequencyTimer: this.#frequencyTimer,
      dutyPosition: this.#dutyPosition,
      enabled: this.enabled,
      dacEnabled: this.#dacEnabled
    };
  }
  deserialize(s) {
    this.duty = s.duty;
    this.lengthCounter = s.lengthCounter;
    this.lengthEnabled = s.lengthEnabled;
    this.envelopeInitialVolume = s.envelopeInitialVolume;
    this.envelopeDirection = s.envelopeDirection;
    this.envelopePeriod = s.envelopePeriod;
    this.#envelopeTimer = s.envelopeTimer;
    this.#volume = s.volume;
    this.frequency = s.frequency;
    this.#frequencyTimer = s.frequencyTimer;
    this.#dutyPosition = s.dutyPosition;
    this.enabled = s.enabled;
    this.#dacEnabled = s.dacEnabled;
  }
  reset() {
    this.duty = 0;
    this.lengthCounter = 0;
    this.lengthEnabled = false;
    this.envelopeInitialVolume = 0;
    this.envelopeDirection = 0;
    this.envelopePeriod = 0;
    this.#envelopeTimer = 0;
    this.#volume = 0;
    this.frequency = 0;
    this.#frequencyTimer = 0;
    this.#dutyPosition = 0;
    this.enabled = false;
    this.#dacEnabled = false;
  }
};
var WAVE_BANK_SIZE = 16;
var PsgChannel3 = class {
  /** Wave RAM: two banks of 16 bytes (32 4-bit digits each), bank 0 first */
  waveRam = new Uint8Array(WAVE_BANK_SIZE * 2);
  enabled = false;
  #dacEnabled = false;
  lengthCounter = 0;
  lengthEnabled = false;
  volumeCode = 0;
  // 0-3
  /** SOUND3CNT_H bit 15: play at 75% whatever the volume code says */
  forceVolume = false;
  frequency = 0;
  #frequencyTimer = 0;
  /** Digit being played: 0-31 within the selected bank, 0-63 across both banks in dimension mode */
  #sampleIndex = 0;
  /** NR30 bit 5, Wave RAM dimension: false = one bank (32 digits), true = two banks (64 digits) */
  bankMode = false;
  /** NR30 bit 6: the bank played back in one-bank mode; the CPU reads and writes the other one */
  bankSelect = 0;
  get output() {
    if (!this.enabled || !this.#dacEnabled) {
      return 0;
    }
    const bank = this.bankMode ? this.#sampleIndex >> 5 : this.bankSelect;
    const digit = this.#sampleIndex & 31;
    const byte = this.waveRam[bank * WAVE_BANK_SIZE + (digit >> 1)];
    const nibble = (digit & 1) === 0 ? byte >> 4 : byte & 15;
    if (this.forceVolume) {
      return nibble * 3 >> 2;
    }
    return nibble >> WAVE_VOLUME_SHIFT[this.volumeCode];
  }
  /** Write NR30 (SOUND3CNT_L, 0x70): dimension, bank select, playback */
  writeControl(value) {
    this.bankMode = (value & 1 << 5) !== 0;
    this.bankSelect = value >> 6 & 1;
    this.#dacEnabled = (value & 1 << 7) !== 0;
    if (!this.#dacEnabled) {
      this.enabled = false;
    }
  }
  /** Read NR30 */
  readControl() {
    return (this.bankMode ? 1 << 5 : 0) | this.bankSelect << 6 | (this.#dacEnabled ? 1 << 7 : 0);
  }
  /** Write NR31 (0x72): length */
  writeLength(value) {
    this.lengthCounter = 256 - (value & 255);
  }
  /** Write NR32 (0x73): volume code (bits 5-6) and force 75% (bit 7) */
  writeVolume(value) {
    this.volumeCode = value >> 5 & 3;
    this.forceVolume = (value & 128) !== 0;
  }
  /** Read NR32 */
  readVolume() {
    return this.volumeCode << 5 | (this.forceVolume ? 128 : 0);
  }
  /** Write NR33 (SOUND3CNT_X low byte, 0x74): sample rate bits 0-7 */
  writeFrequencyLow(value) {
    this.frequency = this.frequency & 1792 | value & 255;
  }
  /** Write NR34 (0x75): sample rate bits 8-10, length enable, and restart (bit 7) */
  writeFrequencyHigh(value) {
    this.frequency = this.frequency & 255 | (value & 7) << 8;
    this.lengthEnabled = (value & 64) !== 0;
    if (value & 128) {
      this.#trigger();
    }
  }
  /** Read NR34: only the length enable (bit 6) is readable */
  readFrequencyHigh() {
    return this.lengthEnabled ? 64 : 0;
  }
  #trigger() {
    this.enabled = true;
    if (this.lengthCounter === 0) {
      this.lengthCounter = 256;
    }
    this.#frequencyTimer = waveStepCycles(this.frequency);
    this.#sampleIndex = 0;
    if (!this.#dacEnabled) {
      this.enabled = false;
    }
  }
  /** Advance the frequency timer by the given number of CPU cycles */
  clockTimer(cycles) {
    this.#frequencyTimer -= cycles;
    const mask = this.bankMode ? 63 : 31;
    while (this.#frequencyTimer <= 0) {
      this.#frequencyTimer += waveStepCycles(this.frequency);
      this.#sampleIndex = this.#sampleIndex + 1 & mask;
    }
  }
  clockLength() {
    if (this.lengthEnabled && this.lengthCounter > 0) {
      this.lengthCounter--;
      if (this.lengthCounter === 0) {
        this.enabled = false;
      }
    }
  }
  /**
   * Write a byte of wave RAM as the CPU sees it. GBATEK SOUND3CNT_L: "reading/writing to/from
   * wave RAM will address the other (not selected) bank".
   */
  writeWaveRam(offset, value) {
    this.waveRam[this.#cpuBankBase() + (offset & 15)] = value & 255;
  }
  /** Read a byte of wave RAM as the CPU sees it (the bank not selected for playback) */
  readWaveRam(offset) {
    return this.waveRam[this.#cpuBankBase() + (offset & 15)];
  }
  #cpuBankBase() {
    return (this.bankSelect ^ 1) * WAVE_BANK_SIZE;
  }
  serialize() {
    return {
      waveRam: new Uint8Array(this.waveRam),
      enabled: this.enabled,
      dacEnabled: this.#dacEnabled,
      lengthCounter: this.lengthCounter,
      lengthEnabled: this.lengthEnabled,
      volumeCode: this.volumeCode,
      forceVolume: this.forceVolume,
      frequency: this.frequency,
      frequencyTimer: this.#frequencyTimer,
      sampleIndex: this.#sampleIndex,
      bankMode: this.bankMode,
      bankSelect: this.bankSelect
    };
  }
  deserialize(s) {
    if (s.waveRam.length === WAVE_BANK_SIZE) {
      this.waveRam.set(s.waveRam, 0);
      this.waveRam.set(s.waveRam, WAVE_BANK_SIZE);
    } else {
      this.waveRam.set(s.waveRam);
    }
    this.enabled = s.enabled;
    this.#dacEnabled = s.dacEnabled;
    this.lengthCounter = s.lengthCounter;
    this.lengthEnabled = s.lengthEnabled;
    this.volumeCode = s.volumeCode;
    this.forceVolume = s.forceVolume ?? false;
    this.frequency = s.frequency;
    this.#frequencyTimer = s.frequencyTimer;
    this.#sampleIndex = s.sampleIndex;
    this.bankMode = s.bankMode;
    this.bankSelect = s.bankSelect;
  }
  /** Clear the registers and stop playback, keeping wave RAM (what master sound off does) */
  powerOff() {
    this.enabled = false;
    this.#dacEnabled = false;
    this.lengthCounter = 0;
    this.lengthEnabled = false;
    this.volumeCode = 0;
    this.forceVolume = false;
    this.frequency = 0;
    this.#frequencyTimer = 0;
    this.#sampleIndex = 0;
    this.bankMode = false;
    this.bankSelect = 0;
  }
  reset() {
    this.powerOff();
    this.waveRam.fill(0);
  }
};
var PsgChannel4 = class {
  lengthCounter = 0;
  lengthEnabled = false;
  envelopeInitialVolume = 0;
  envelopeDirection = 0;
  envelopePeriod = 0;
  #envelopeTimer = 0;
  #volume = 0;
  clockShift = 0;
  widthMode = false;
  // false = 15-bit LFSR, true = 7-bit LFSR
  divisorCode = 0;
  #lfsr = 32767;
  #frequencyTimer = 0;
  enabled = false;
  #dacEnabled = false;
  get output() {
    if (!this.enabled || !this.#dacEnabled) {
      return 0;
    }
    return (~this.#lfsr & 1) * this.#volume;
  }
  /** Write NR41 (SOUND4CNT_L low byte, 0x78): length */
  writeLength(value) {
    this.lengthCounter = 64 - (value & 63);
  }
  /** Write NR42 (0x79): envelope. A zero volume with a decreasing envelope turns the DAC off. */
  writeEnvelope(value) {
    this.envelopePeriod = value & 7;
    this.envelopeDirection = value >> 3 & 1;
    this.envelopeInitialVolume = value >> 4 & 15;
    this.#dacEnabled = (value & 248) !== 0;
    if (!this.#dacEnabled) {
      this.enabled = false;
    }
  }
  /** Read NR42 */
  readEnvelope() {
    return this.envelopePeriod | this.envelopeDirection << 3 | this.envelopeInitialVolume << 4;
  }
  /** Write NR43 (SOUND4CNT_H low byte, 0x7C): dividing ratio, counter width, shift clock */
  writeFrequency(value) {
    this.divisorCode = value & 7;
    this.widthMode = (value & 1 << 3) !== 0;
    this.clockShift = value >> 4 & 15;
  }
  /** Read NR43 */
  readFrequency() {
    return this.divisorCode | (this.widthMode ? 1 << 3 : 0) | this.clockShift << 4;
  }
  /** Write NR44 (0x7D): length enable and restart (bit 7) */
  writeControl(value) {
    this.lengthEnabled = (value & 64) !== 0;
    if (value & 128) {
      this.#trigger();
    }
  }
  /** Read NR44: only the length enable (bit 6) is readable */
  readControl() {
    return this.lengthEnabled ? 64 : 0;
  }
  #trigger() {
    this.enabled = true;
    if (this.lengthCounter === 0) {
      this.lengthCounter = 64;
    }
    this.#lfsr = this.widthMode ? 127 : 32767;
    this.#frequencyTimer = noiseStepCycles(this.divisorCode, this.clockShift);
    this.#volume = this.envelopeInitialVolume;
    this.#envelopeTimer = this.envelopePeriod;
    if (!this.#dacEnabled) {
      this.enabled = false;
    }
  }
  /** Advance the frequency timer by the given number of CPU cycles */
  clockTimer(cycles) {
    this.#frequencyTimer -= cycles;
    while (this.#frequencyTimer <= 0) {
      this.#frequencyTimer += noiseStepCycles(this.divisorCode, this.clockShift);
      const xor = this.#lfsr & 1 ^ this.#lfsr >> 1 & 1;
      this.#lfsr >>= 1;
      this.#lfsr |= xor << 14;
      if (this.widthMode) {
        this.#lfsr = this.#lfsr & ~(1 << 6) | xor << 6;
      }
    }
  }
  clockLength() {
    if (this.lengthEnabled && this.lengthCounter > 0) {
      this.lengthCounter--;
      if (this.lengthCounter === 0) {
        this.enabled = false;
      }
    }
  }
  clockEnvelope() {
    if (this.envelopePeriod === 0) {
      return;
    }
    if (this.#envelopeTimer > 0) {
      this.#envelopeTimer--;
    }
    if (this.#envelopeTimer === 0) {
      this.#envelopeTimer = this.envelopePeriod;
      if (this.envelopeDirection === 1 && this.#volume < 15) {
        this.#volume++;
      } else if (this.envelopeDirection === 0 && this.#volume > 0) {
        this.#volume--;
      }
    }
  }
  serialize() {
    return {
      lengthCounter: this.lengthCounter,
      lengthEnabled: this.lengthEnabled,
      envelopeInitialVolume: this.envelopeInitialVolume,
      envelopeDirection: this.envelopeDirection,
      envelopePeriod: this.envelopePeriod,
      envelopeTimer: this.#envelopeTimer,
      volume: this.#volume,
      clockShift: this.clockShift,
      widthMode: this.widthMode,
      divisorCode: this.divisorCode,
      lfsr: this.#lfsr,
      frequencyTimer: this.#frequencyTimer,
      enabled: this.enabled,
      dacEnabled: this.#dacEnabled
    };
  }
  deserialize(s) {
    this.lengthCounter = s.lengthCounter;
    this.lengthEnabled = s.lengthEnabled;
    this.envelopeInitialVolume = s.envelopeInitialVolume;
    this.envelopeDirection = s.envelopeDirection;
    this.envelopePeriod = s.envelopePeriod;
    this.#envelopeTimer = s.envelopeTimer;
    this.#volume = s.volume;
    this.clockShift = s.clockShift;
    this.widthMode = s.widthMode;
    this.divisorCode = s.divisorCode;
    this.#lfsr = s.lfsr;
    this.#frequencyTimer = s.frequencyTimer;
    this.enabled = s.enabled;
    this.#dacEnabled = s.dacEnabled;
  }
  reset() {
    this.lengthCounter = 0;
    this.lengthEnabled = false;
    this.envelopeInitialVolume = 0;
    this.envelopeDirection = 0;
    this.envelopePeriod = 0;
    this.#envelopeTimer = 0;
    this.#volume = 0;
    this.clockShift = 0;
    this.widthMode = false;
    this.divisorCode = 0;
    this.#lfsr = 32767;
    this.#frequencyTimer = 0;
    this.enabled = false;
    this.#dacEnabled = false;
  }
};

// node_modules/@gba-kit/gba-emulator/dist/apu/apu.js
var RING_BUFFER_SIZE = 4096;
var DEFAULT_SAMPLE_RATE = 32768;
var PSG_RATIO_SHIFT = [4, 3, 2, 2];
var Apu = class {
  // PSG channels
  #ch1 = new PsgChannel1();
  #ch2 = new PsgChannel2();
  #ch3 = new PsgChannel3();
  #ch4 = new PsgChannel4();
  // DirectSound channels
  #dsA = new DirectSoundChannel();
  #dsB = new DirectSoundChannel();
  // Frame sequencer
  #frameSequencerTimer = 0;
  #frameSequencerStep = 0;
  // Sample output timing
  #sampleTimer = 0;
  /** CPU cycles between output samples */
  #cyclesPerSample;
  // Ring buffer (interleaved stereo: L, R, L, R, ...)
  #ringBuffer = new Float32Array(RING_BUFFER_SIZE * 2);
  #ringWritePos = 0;
  #ringReadPos = 0;
  #ringSamples = 0;
  // SOUNDCNT_L: PSG volume & routing
  #psgVolumeRight = 0;
  // 0-7
  #psgVolumeLeft = 0;
  // 0-7
  #psgEnableRight = 0;
  // bits 0-3 = ch1-4 right
  #psgEnableLeft = 0;
  // bits 0-3 = ch1-4 left
  // SOUNDCNT_X: master enable
  #masterEnable = false;
  // SOUNDBIAS
  #biasLevel = 512;
  #biasResolution = 0;
  // 0-3
  // Timer and DMA references
  #timers = null;
  #dma = null;
  #clock;
  /** The machine cycle the channels, the frame sequencer and the sample timer have reached. */
  #syncedCycle;
  constructor(clock, sampleRate = DEFAULT_SAMPLE_RATE) {
    this.#clock = clock;
    this.#syncedCycle = clock.currentCycle;
    this.#cyclesPerSample = Math.floor(CPU_FREQ / sampleRate);
  }
  /** Bring the APU up to the machine's clock. */
  #sync() {
    this.#syncTo(this.#clock.currentCycle);
  }
  /** Bring the APU up to the machine cycle `cycle`, if it has not reached it yet. */
  #syncTo(cycle) {
    if (cycle > this.#syncedCycle) {
      this.#advance(cycle - this.#syncedCycle);
      this.#syncedCycle = cycle;
    }
  }
  // ─── Timer Integration ─────────────────────────────────────────────
  /** Connect to the timer controller and register FIFO overflow callbacks */
  connectTimers(timers) {
    this.#timers = timers;
    this.#installTimerCallbacks();
  }
  /** Connect to the DMA controller for sound FIFO refills */
  connectDma(dma) {
    this.#dma = dma;
  }
  #installTimerCallbacks() {
    if (!this.#timers) {
      return;
    }
    this.#timers.setOverflowCallback(0, (at) => {
      this.#syncTo(at);
      if (this.#dsA.timerSelect === 0) {
        this.#dsA.popSample();
        if (this.#dsA.needsRefill()) {
          this.#dma?.requestSoundFifo(MMIO.FIFO_A);
        }
      }
      if (this.#dsB.timerSelect === 0) {
        this.#dsB.popSample();
        if (this.#dsB.needsRefill()) {
          this.#dma?.requestSoundFifo(MMIO.FIFO_B);
        }
      }
    });
    this.#timers.setOverflowCallback(1, (at) => {
      this.#syncTo(at);
      if (this.#dsA.timerSelect === 1) {
        this.#dsA.popSample();
        if (this.#dsA.needsRefill()) {
          this.#dma?.requestSoundFifo(MMIO.FIFO_A);
        }
      }
      if (this.#dsB.timerSelect === 1) {
        this.#dsB.popSample();
        if (this.#dsB.needsRefill()) {
          this.#dma?.requestSoundFifo(MMIO.FIFO_B);
        }
      }
    });
  }
  // ─── MMIO Register Access ──────────────────────────────────────────
  /**
   * Read the halfword at an even `offset` (relative to 0x04000000, 0x60-0x9E), with the
   * write-only and unused bits read as 0 (GBATEK "GBA Sound Channel 1-4", mGBA src/gba/io.c
   * GBAIOWrite masks).
   */
  readRegister16(offset) {
    this.#sync();
    switch (offset) {
      case 96:
        return this.#ch1.readSweep();
      case 98:
        return this.#ch1.readLengthDuty() | this.#ch1.readEnvelope() << 8;
      case 100:
        return this.#ch1.readFrequencyHigh() << 8;
      case 104:
        return this.#ch2.readLengthDuty() | this.#ch2.readEnvelope() << 8;
      case 108:
        return this.#ch2.readFrequencyHigh() << 8;
      case 112:
        return this.#ch3.readControl();
      case 114:
        return this.#ch3.readVolume() << 8;
      case 116:
        return this.#ch3.readFrequencyHigh() << 8;
      case 120:
        return this.#ch4.readEnvelope() << 8;
      case 124:
        return this.#ch4.readFrequency() | this.#ch4.readControl() << 8;
      case 128:
        return this.#readSoundcntL();
      case 130:
        return this.#readSoundcntH();
      case 132:
        return this.#readSoundcntX();
      case 136:
        return this.#readSoundbias();
      default:
        if (offset >= 144 && offset <= 159) {
          const ramOffset = offset - 144;
          return this.#ch3.readWaveRam(ramOffset) | this.#ch3.readWaveRam(ramOffset + 1) << 8;
        }
        return 0;
    }
  }
  /**
   * Write one byte at `offset` (relative to 0x04000000, 0x60-0xA7). Each byte of a sound
   * register has its own effect: a store to NRx3 sets frequency bits only, and only the NRx4
   * byte restarts a channel (mGBA src/gba/io.c GBAIOWrite8, NanoBoyAdvance bus/io.cc).
   */
  writeRegister8(offset, value) {
    this.#sync();
    value &= 255;
    if (offset < 130 && !this.#masterEnable) {
      return;
    }
    switch (offset) {
      case 96:
        this.#ch1.writeSweep(value);
        break;
      case 98:
        this.#ch1.writeLengthDuty(value);
        break;
      case 99:
        this.#ch1.writeEnvelope(value);
        break;
      case 100:
        this.#ch1.writeFrequencyLow(value);
        break;
      case 101:
        this.#ch1.writeFrequencyHigh(value);
        break;
      case 104:
        this.#ch2.writeLengthDuty(value);
        break;
      case 105:
        this.#ch2.writeEnvelope(value);
        break;
      case 108:
        this.#ch2.writeFrequencyLow(value);
        break;
      case 109:
        this.#ch2.writeFrequencyHigh(value);
        break;
      case 112:
        this.#ch3.writeControl(value);
        break;
      case 114:
        this.#ch3.writeLength(value);
        break;
      case 115:
        this.#ch3.writeVolume(value);
        break;
      case 116:
        this.#ch3.writeFrequencyLow(value);
        break;
      case 117:
        this.#ch3.writeFrequencyHigh(value);
        break;
      case 120:
        this.#ch4.writeLength(value);
        break;
      case 121:
        this.#ch4.writeEnvelope(value);
        break;
      case 124:
        this.#ch4.writeFrequency(value);
        break;
      case 125:
        this.#ch4.writeControl(value);
        break;
      case 128:
        this.#psgVolumeRight = value & 7;
        this.#psgVolumeLeft = value >> 4 & 7;
        break;
      case 129:
        this.#psgEnableRight = value & 15;
        this.#psgEnableLeft = value >> 4;
        break;
      case 130:
        this.#writeSoundcntHLow(value);
        break;
      case 131:
        this.#writeSoundcntHHigh(value);
        break;
      case 132:
        this.#writeSoundcntX(value);
        break;
      case 136:
        this.#biasLevel = this.#biasLevel & 768 | value & 254;
        break;
      case 137:
        this.#biasLevel = this.#biasLevel & 255 | (value & 3) << 8;
        this.#biasResolution = value >> 6;
        break;
      default:
        if (offset >= 144 && offset <= 159) {
          this.#ch3.writeWaveRam(offset - 144, value);
        } else if (offset >= 160 && offset <= 167) {
          this.#fifo(offset).writeFifo(offset, value, 1);
        }
        break;
    }
  }
  /** Write a halfword at an even `offset` (0x60-0xA6): a FIFO takes it whole, a register byte by byte */
  writeRegister16(offset, value) {
    this.#sync();
    if (offset >= 160 && offset <= 167) {
      this.#fifo(offset).writeFifo(offset, value & 65535, 2);
      return;
    }
    this.writeRegister8(offset, value);
    this.writeRegister8(offset + 1, value >> 8);
  }
  /** Write a word at a word-aligned `offset` (0x60-0xA4): a FIFO takes it whole, a register by halfwords */
  writeRegister32(offset, value) {
    if (offset === 160 || offset === 164) {
      this.#fifo(offset).writeFifo(0, value, 4);
      return;
    }
    this.writeRegister16(offset, value & 65535);
    this.writeRegister16(offset + 2, value >>> 16);
  }
  /** FIFO A for 0xA0-0xA3, FIFO B for 0xA4-0xA7 */
  #fifo(offset) {
    return offset < 164 ? this.#dsA : this.#dsB;
  }
  // ─── SOUNDCNT_L (0x80): PSG Volume & Routing ──────────────────────
  #readSoundcntL() {
    return this.#psgVolumeRight & 7 | (this.#psgVolumeLeft & 7) << 4 | (this.#psgEnableRight & 15) << 8 | (this.#psgEnableLeft & 15) << 12;
  }
  // ─── SOUNDCNT_H (0x82): DirectSound Control ───────────────────────
  #readSoundcntH() {
    return this.#psgMasterVolume | (this.#dsA.fullVolume ? 1 << 2 : 0) | (this.#dsB.fullVolume ? 1 << 3 : 0) | (this.#dsA.enableRight ? 1 << 8 : 0) | (this.#dsA.enableLeft ? 1 << 9 : 0) | this.#dsA.timerSelect << 10 | (this.#dsB.enableRight ? 1 << 12 : 0) | (this.#dsB.enableLeft ? 1 << 13 : 0) | this.#dsB.timerSelect << 14;
  }
  /** SOUNDCNT_H bits 0-7: PSG volume ratio, DirectSound A/B volume */
  #writeSoundcntHLow(value) {
    this.#psgMasterVolume = value & 3;
    this.#dsA.fullVolume = (value & 1 << 2) !== 0;
    this.#dsB.fullVolume = (value & 1 << 3) !== 0;
  }
  /** SOUNDCNT_H bits 8-15: DirectSound routing and timers; bits 11 and 15 reset a FIFO when written as 1 */
  #writeSoundcntHHigh(value) {
    this.#dsA.enableRight = (value & 1 << 0) !== 0;
    this.#dsA.enableLeft = (value & 1 << 1) !== 0;
    this.#dsA.timerSelect = value >> 2 & 1;
    if (value & 1 << 3) {
      this.#dsA.resetFifo();
    }
    this.#dsB.enableRight = (value & 1 << 4) !== 0;
    this.#dsB.enableLeft = (value & 1 << 5) !== 0;
    this.#dsB.timerSelect = value >> 6 & 1;
    if (value & 1 << 7) {
      this.#dsB.resetFifo();
    }
  }
  /** PSG master volume ratio from SOUNDCNT_H bits 0-1 (0=25%, 1=50%, 2=100%) */
  #psgMasterVolume = 0;
  // ─── SOUNDCNT_X (0x84): Master Enable ─────────────────────────────
  #readSoundcntX() {
    return (this.#ch1.enabled ? 1 : 0) | (this.#ch2.enabled ? 2 : 0) | (this.#ch3.enabled ? 4 : 0) | (this.#ch4.enabled ? 8 : 0) | (this.#masterEnable ? 128 : 0);
  }
  #writeSoundcntX(value) {
    const wasEnabled = this.#masterEnable;
    this.#masterEnable = (value & 128) !== 0;
    if (wasEnabled && !this.#masterEnable) {
      this.#ch1.reset();
      this.#ch2.reset();
      this.#ch3.powerOff();
      this.#ch4.reset();
      this.#psgVolumeRight = 0;
      this.#psgVolumeLeft = 0;
      this.#psgEnableRight = 0;
      this.#psgEnableLeft = 0;
    }
  }
  // ─── SOUNDBIAS (0x88) ─────────────────────────────────────────────
  #readSoundbias() {
    return this.#biasLevel | this.#biasResolution << 14;
  }
  // ─── Sample Generation ─────────────────────────────────────────────
  /** Advance the channels, the frame sequencer and the sample timer by `cycles` CPU cycles. */
  #advance(cycles) {
    while (cycles > 0) {
      const slice = Math.min(cycles, Math.max(0, this.#cyclesPerSample - this.#sampleTimer));
      cycles -= slice;
      if (this.#masterEnable) {
        this.#ch1.clockTimer(slice);
        this.#ch2.clockTimer(slice);
        this.#ch3.clockTimer(slice);
        this.#ch4.clockTimer(slice);
        this.#frameSequencerTimer += slice;
        while (this.#frameSequencerTimer >= FRAME_SEQUENCER_PERIOD) {
          this.#frameSequencerTimer -= FRAME_SEQUENCER_PERIOD;
          this.#clockFrameSequencer();
        }
      }
      this.#sampleTimer += slice;
      if (this.#sampleTimer >= this.#cyclesPerSample) {
        this.#sampleTimer -= this.#cyclesPerSample;
        if (this.#masterEnable) {
          this.#generateSample();
        } else {
          this.#pushSample(0, 0);
        }
      }
    }
  }
  #clockFrameSequencer() {
    const step = this.#frameSequencerStep;
    if ((step & 1) === 0) {
      this.#ch1.clockLength();
      this.#ch2.clockLength();
      this.#ch3.clockLength();
      this.#ch4.clockLength();
    }
    if (step === 2 || step === 6) {
      this.#ch1.clockSweep();
    }
    if (step === 7) {
      this.#ch1.clockEnvelope();
      this.#ch2.clockEnvelope();
      this.#ch4.clockEnvelope();
    }
    this.#frameSequencerStep = step + 1 & 7;
  }
  /**
   * Mix one output sample in the 10-bit DAC's units. GBATEK "Max Output Levels": "Each of the
   * two FIFOs can span the FULL output range (+/-200h). Each of the four PSGs can span one
   * QUARTER of the output range (+/-80h)." The sum plus SOUNDBIAS is clipped to 0..3FFh, and
   * the sink gets it relative to the bias (mGBA src/gba/audio.c _applyBias), 0x200 = 1.0.
   */
  #generateSample() {
    const ch1Out = this.#ch1.output;
    const ch2Out = this.#ch2.output;
    const ch3Out = this.#ch3.output;
    const ch4Out = this.#ch4.output;
    let psgLeft = 0;
    let psgRight = 0;
    if (this.#psgEnableLeft & 1) {
      psgLeft += ch1Out;
    }
    if (this.#psgEnableLeft & 2) {
      psgLeft += ch2Out;
    }
    if (this.#psgEnableLeft & 4) {
      psgLeft += ch3Out;
    }
    if (this.#psgEnableLeft & 8) {
      psgLeft += ch4Out;
    }
    if (this.#psgEnableRight & 1) {
      psgRight += ch1Out;
    }
    if (this.#psgEnableRight & 2) {
      psgRight += ch2Out;
    }
    if (this.#psgEnableRight & 4) {
      psgRight += ch3Out;
    }
    if (this.#psgEnableRight & 8) {
      psgRight += ch4Out;
    }
    const psgShift = PSG_RATIO_SHIFT[this.#psgMasterVolume];
    psgLeft = (psgLeft << 3) * (this.#psgVolumeLeft + 1) >> psgShift;
    psgRight = (psgRight << 3) * (this.#psgVolumeRight + 1) >> psgShift;
    const dsA = this.#dsA.currentSample << 2 >> (this.#dsA.fullVolume ? 0 : 1);
    const dsB = this.#dsB.currentSample << 2 >> (this.#dsB.fullVolume ? 0 : 1);
    const left = psgLeft + (this.#dsA.enableLeft ? dsA : 0) + (this.#dsB.enableLeft ? dsB : 0);
    const right = psgRight + (this.#dsA.enableRight ? dsA : 0) + (this.#dsB.enableRight ? dsB : 0);
    this.#pushSample(this.#dacOutput(left), this.#dacOutput(right));
  }
  /** Add SOUNDBIAS, clip to the DAC's 0..3FFh, and scale the level around the bias to the sink's [-1, 1] */
  #dacOutput(level) {
    const dac = Math.min(1023, Math.max(0, level + this.#biasLevel));
    return Math.min(1, Math.max(-1, (dac - this.#biasLevel) / 512));
  }
  #pushSample(left, right) {
    if (this.#ringSamples >= RING_BUFFER_SIZE) {
      this.#ringReadPos = (this.#ringReadPos + 2) % (RING_BUFFER_SIZE * 2);
      this.#ringSamples--;
    }
    this.#ringBuffer[this.#ringWritePos] = left;
    this.#ringBuffer[this.#ringWritePos + 1] = right;
    this.#ringWritePos = (this.#ringWritePos + 2) % (RING_BUFFER_SIZE * 2);
    this.#ringSamples++;
  }
  // ─── Audio Output ──────────────────────────────────────────────────
  /**
   * Read interleaved stereo samples into the output buffer.
   * Returns the number of sample frames (pairs) written.
   * The output array should have room for `output.length / 2` stereo pairs.
   */
  readSamples(output) {
    this.#sync();
    const requestedFrames = Math.floor(output.length / 2);
    const available = Math.min(requestedFrames, this.#ringSamples);
    for (let i = 0; i < available; i++) {
      output[i * 2] = this.#ringBuffer[this.#ringReadPos];
      output[i * 2 + 1] = this.#ringBuffer[this.#ringReadPos + 1];
      this.#ringReadPos = (this.#ringReadPos + 2) % (RING_BUFFER_SIZE * 2);
    }
    this.#ringSamples -= available;
    for (let i = available * 2; i < output.length; i++) {
      output[i] = 0;
    }
    return available;
  }
  // ─── Serialization ─────────────────────────────────────────────────
  /**
   * Serialize to a plain snapshot, the APU as it stands at the machine's clock. The output ring
   * buffer is ephemeral audio and stays out of it.
   */
  serialize() {
    this.#sync();
    return {
      ch1: this.#ch1.serialize(),
      ch2: this.#ch2.serialize(),
      ch3: this.#ch3.serialize(),
      ch4: this.#ch4.serialize(),
      dsA: this.#dsA.serialize(),
      dsB: this.#dsB.serialize(),
      frameSequencerTimer: this.#frameSequencerTimer,
      frameSequencerStep: this.#frameSequencerStep,
      sampleTimer: this.#sampleTimer,
      psgVolumeRight: this.#psgVolumeRight,
      psgVolumeLeft: this.#psgVolumeLeft,
      psgEnableRight: this.#psgEnableRight,
      psgEnableLeft: this.#psgEnableLeft,
      psgMasterVolume: this.#psgMasterVolume,
      masterEnable: this.#masterEnable,
      biasLevel: this.#biasLevel,
      biasResolution: this.#biasResolution
    };
  }
  /** Restore from a snapshot; the machine's clock is already restored to the snapshot's cycle. */
  deserialize(snap) {
    this.#syncedCycle = this.#clock.currentCycle;
    this.#ch1.deserialize(snap.ch1);
    this.#ch2.deserialize(snap.ch2);
    this.#ch3.deserialize(snap.ch3);
    this.#ch4.deserialize(snap.ch4);
    this.#dsA.deserialize(snap.dsA);
    this.#dsB.deserialize(snap.dsB);
    this.#frameSequencerTimer = snap.frameSequencerTimer;
    this.#frameSequencerStep = snap.frameSequencerStep;
    this.#sampleTimer = snap.sampleTimer;
    this.#psgVolumeRight = snap.psgVolumeRight;
    this.#psgVolumeLeft = snap.psgVolumeLeft;
    this.#psgEnableRight = snap.psgEnableRight;
    this.#psgEnableLeft = snap.psgEnableLeft;
    this.#psgMasterVolume = snap.psgMasterVolume;
    this.#masterEnable = snap.masterEnable;
    this.#biasLevel = snap.biasLevel & 1022;
    this.#biasResolution = snap.biasResolution;
    this.#ringBuffer.fill(0);
    this.#ringWritePos = 0;
    this.#ringReadPos = 0;
    this.#ringSamples = 0;
    this.#installTimerCallbacks();
  }
  // ─── Reset ─────────────────────────────────────────────────────────
  reset() {
    this.#syncedCycle = this.#clock.currentCycle;
    this.#ch1.reset();
    this.#ch2.reset();
    this.#ch3.reset();
    this.#ch4.reset();
    this.#dsA.reset();
    this.#dsB.reset();
    this.#frameSequencerTimer = 0;
    this.#frameSequencerStep = 0;
    this.#sampleTimer = 0;
    this.#ringBuffer.fill(0);
    this.#ringWritePos = 0;
    this.#ringReadPos = 0;
    this.#ringSamples = 0;
    this.#psgVolumeRight = 0;
    this.#psgVolumeLeft = 0;
    this.#psgEnableRight = 0;
    this.#psgEnableLeft = 0;
    this.#psgMasterVolume = 0;
    this.#masterEnable = false;
    this.#biasLevel = 512;
    this.#biasResolution = 0;
    this.#installTimerCallbacks();
  }
};

// node_modules/@gba-kit/gba-emulator/dist/bios-image.js
var BIOS_SIZE = 16384;
var SWI_DISPATCH = 160;
var HALT = 244;
var CUSTOM_HALT = 248;
var STOP = 260;
var VBLANK_INTR_WAIT = 268;
var INTR_WAIT = 276;
var SOFT_RESET = 352;
var NOP_CALL = 516;
var SWI_TABLE = 520;
var BIT_UNPACK_ENDLESS = 680;
var HUFF_UNCOMP_ENDLESS = 740;
var ROUTINES = /* @__PURE__ */ new Map([
  [0, SOFT_RESET],
  [2, HALT],
  [3, STOP],
  [4, INTR_WAIT],
  [5, VBLANK_INTR_WAIT],
  [39, CUSTOM_HALT]
]);
var ENDLESS_ROUTINES = /* @__PURE__ */ new Map([
  [16, BIT_UNPACK_ENDLESS],
  [19, HUFF_UNCOMP_ENDLESS]
]);
var SWI_TABLE_ENTRIES = Math.max(...ROUTINES.keys()) + 1;
function runsInBiosCode(swiNumber) {
  return ROUTINES.has(swiNumber);
}
var DISPATCH_SLOTS = [
  [2, 8],
  [14, 4]
];
var INTR_WAIT_SLOTS = [...DISPATCH_SLOTS, [4, 16]];
var CALLER_STACK_FRAMES = [
  [196, 200, 0, []],
  // SYS mode, before the push
  [200, 212, 8, DISPATCH_SLOTS],
  // the routine runs, and returns to the pop
  [212, 220, 0, []],
  // popped, still in SYS mode
  [HALT, INTR_WAIT + 4, 8, DISPATCH_SLOTS],
  // halt, custom_halt, stop, vblank_intr_wait, intr_wait's push
  [INTR_WAIT + 4, INTR_WAIT + 44, 16, INTR_WAIT_SLOTS],
  // intr_wait up to its pop
  [INTR_WAIT + 44, INTR_WAIT + 48, 8, DISPATCH_SLOTS],
  // its return
  [INTR_WAIT + 48, SOFT_RESET, 16, INTR_WAIT_SLOTS],
  // take_flags, called from intr_wait
  [NOP_CALL, NOP_CALL + 4, 8, DISPATCH_SLOTS],
  [BIT_UNPACK_ENDLESS, HUFF_UNCOMP_ENDLESS + 4, 8, DISPATCH_SLOTS]
];
var SECTIONS = [
  [
    4,
    [
      3786469390,
      // 04: movs pc, lr                    undefined instruction: return past it
      3925868580
      // 08: b swi_dispatch                 SWI vector
    ]
  ],
  [
    24,
    [
      3925868568
      // 18: b irq_handler                  IRQ vector
    ]
  ],
  [
    // irq_handler: call the game's handler from [0x03FFFFFC], the mirror of 0x03007FFC. The game's
    // handler acknowledges IF and sets the IntrWait flags at 0x03007FF8 itself.
    128,
    [
      BIOS_IRQ_STUB_PUSH,
      // 80: stmfd sp!, {r0-r3, r12, lr}
      3818914561,
      // 84: mov r0, #0x04000000
      3801079808,
      // 88: add lr, pc, #0                 lr = 0x90
      3843092484,
      // 8c: ldr pc, [r0, #-4]
      3904720911,
      // 90: ldmfd sp!, {r0-r3, r12, lr}
      3797872644,
      // 94: subs pc, lr, #4
      // Fetched while 0x94 executes, so the BIOS read-protection latch holds it after an IRQ, as it
      // holds the real BIOS's [0x13C+8]. During the game's handler the latch holds the SUBS at 0x94,
      // fetched while the LDR PC at 0x8C executes: the real BIOS's [0x134+8].
      0,
      // 98
      BIOS_LATCH_AFTER_IRQ
      // 9c
    ]
  ],
  [
    // swi_dispatch: entered in SVC mode. It looks up the routine by the SWI's comment byte, runs it
    // in SYS mode with IRQs as the caller had them, and returns with the caller's CPSR.
    SWI_DISPATCH,
    [
      3912062976,
      // a0: stmfd sp!, {r11, r12, lr}
      3848192002,
      // a4: ldrb r12, [lr, #-2]            the number: Thumb swi nn, or ARM swi nn0000
      3801071446,
      // a8: add r11, pc, #0x158            r11 = swi_table
      3885744396,
      // ac: ldr r12, [r11, r12, lsl #2]
      3780096e3,
      // b0: mrs r11, spsr
      3912042496,
      // b4: stmfd sp!, {r11}
      3792416896,
      // b8: and r11, r11, #0x80
      3817582623,
      // bc: orr r11, r11, #0x1f
      3777622027,
      // c0: msr cpsr_fc, r11               SYS mode, the caller's I bit
      3912056836,
      // c4: stmfd sp!, {r2, lr}
      3785416719,
      // c8: mov lr, pc
      3778019100,
      // cc: bx r12
      3904716804,
      // d0: ldmfd sp!, {r2, lr}
      3818963155,
      // d4: mov r12, #0xd3
      3777622028,
      // d8: msr cpsr_fc, r12               back to SVC mode, IRQs off
      3904702464,
      // dc: ldmfd sp!, {r11}
      3781816331,
      // e0: msr spsr_fc, r11
      3904722944,
      // e4: ldmfd sp!, {r11, r12, lr}
      3786469390,
      // e8: movs pc, lr
      // Fetched while the return executes: the latch every SWI leaves, the real BIOS's [0x188+8].
      0,
      // ec
      BIOS_LATCH_AFTER_SWI
      // f0
    ]
  ],
  [
    // halt (0x02), custom_halt (0x27: r2 is the HALTCNT byte), stop (0x03)
    HALT,
    [
      3818921984,
      // f4: mov r2, #0
      3818963713,
      // f8: mov r12, #0x04000000
      3855360769,
      // fc: strb r2, [r12, #0x301]
      3778019102,
      // 100: bx lr
      3818922112,
      // 104: mov r2, #0x80
      3942645754
      // 108: b custom_halt
    ]
  ],
  [
    // vblank_intr_wait (0x05) is IntrWait(1, VBlank). intr_wait (0x04): with r0 set, it first drops
    // the r1 flags already set at 0x03007FF8 and halts. It then takes the r1 flags set there,
    // clearing them, and halts again while there are none. IME is 1 from the first check on.
    VBLANK_INTR_WAIT,
    [
      3818913793,
      // 10c: mov r0, #1
      3818917889,
      // 110: mov r1, #1
      3912056848,
      // 114: stmfd sp!, {r4, lr}
      3818926080,
      // 118: mov r3, #0
      3818930177,
      // 11c: mov r4, #1
      3818963713,
      // 120: mov r12, #0x04000000
      3813670912,
      // 124: cmp r0, #0
      167772161,
      // 128: beq 0x134
      3942645764,
      // 12c: bl take_flags                 discard the flags already set
      3855364865,
      // 130: strb r3, [r12, #0x301]        halt
      3942645762,
      // 134: bl take_flags
      184549372,
      // 138: beq 0x130
      3904716816,
      // 13c: ldmfd sp!, {r4, lr}
      3778019102,
      // 140: bx lr
      // take_flags: r0 = the waited flags set at 0x03FFFFF8 (0x03007FF8), cleared there; Z when none.
      3855364616,
      // 144: strb r3, [r12, #0x208]        IME = 0
      3780911288,
      // 148: ldrh r2, [r12, #-8]
      3759210498,
      // 14c: ands r0, r1, r2
      270671872,
      // 150: eorne r2, r2, r0
      290201784,
      // 154: strhne r2, [r12, #-8]
      3855368712,
      // 158: strb r4, [r12, #0x208]        IME = 1
      3778019102
      // 15c: bx lr
    ]
  ],
  [
    // soft_reset (0x00): clear 0x03007E00-0x03007FFF, set the IRQ and SVC stacks with LR and SPSR
    // zero and the SYS stack, and jump to 0x08000000, or to 0x02000000 when the byte at 0x03007FFA
    // is non-zero, in SYS mode with r0-r12 zero.
    SOFT_RESET,
    [
      3810652383,
      // 160: msr cpsr_c, #0xdf             IRQs off while 0x03007E00-0x03007FFF clears
      3818963713,
      // 164: mov r12, #0x04000000
      3848019974,
      // 168: ldrb r2, [r12, #-6]           [0x03007FFA]
      3796638722,
      // 16c: sub r1, r12, #0x200
      3818913792,
      // 170: mov r0, #0
      3833659396,
      // 174: str r0, [r1], #4
      3780182028,
      // 178: cmp r1, r12
      989855740,
      // 17c: blo 0x174
      3813801984,
      // 180: cmp r2, #0
      60826370,
      // 184: moveq r2, #0x08000000
      329262082,
      // 188: movne r2, #0x02000000
      3810652370,
      // 18c: msr cpsr_c, #0xd2             IRQ mode
      3852456032,
      // 190: ldr sp, =0x03007fa0
      3818971136,
      // 194: mov lr, #0
      3781816320,
      // 198: msr spsr_fc, r0
      3810652371,
      // 19c: msr cpsr_c, #0xd3             SVC mode
      3852456020,
      // 1a0: ldr sp, =0x03007fe0
      3818971136,
      // 1a4: mov lr, #0
      3781816320,
      // 1a8: msr spsr_fc, r0
      3818917919,
      // 1ac: mov r1, #0x1f
      3777622017,
      // 1b0: msr cpsr_fc, r1               SYS mode, IRQs on, flags clear
      3852456004,
      // 1b4: ldr sp, =0x03007f00
      3785416706,
      // 1b8: mov lr, r2
      3818917888,
      // 1bc: mov r1, #0
      3818921984,
      // 1c0: mov r2, #0
      3818926080,
      // 1c4: mov r3, #0
      3818930176,
      // 1c8: mov r4, #0
      3818934272,
      // 1cc: mov r5, #0
      3818938368,
      // 1d0: mov r6, #0
      3818942464,
      // 1d4: mov r7, #0
      3818946560,
      // 1d8: mov r8, #0
      3818950656,
      // 1dc: mov r9, #0
      3818954752,
      // 1e0: mov r10, #0
      3818958848,
      // 1e4: mov r11, #0
      3818962944,
      // 1e8: mov r12, #0
      3778019102,
      // 1ec: bx lr
      // Fetched while the jump executes: the latch the boot leaves, the real BIOS's [0xDC+8].
      0,
      // 1f0
      BIOS_LATCH_AFTER_BOOT,
      // 1f4
      50364320,
      // 1f8: the IRQ stack
      50364384,
      // 1fc: the SVC stack
      50364160
      // 200: the SYS stack
    ]
  ],
  [
    NOP_CALL,
    [
      3778019102
      // 204: bx lr
    ]
  ],
  [
    SWI_TABLE,
    Array.from({ length: SWI_TABLE_ENTRIES }, (_, n) => ROUTINES.get(n) ?? ENDLESS_ROUTINES.get(n) ?? NOP_CALL)
  ],
  [
    // bit_unpack_endless (0x10 with a source width of 0): the real BIOS's unit loop stays on the
    // first source byte. Each unit is 0, or the offset when bit 31 adds it to zero units too; each
    // time the units reach 32 bits, a word of them is stored and the destination moves on, forever.
    BIT_UNPACK_ENDLESS,
    [
      3851599876,
      // 2a8: ldr r12, [r2, #4]             data offset
      3855753219,
      // 2ac: ldrb r2, [r2, #3]             destination width
      3800039425,
      // 2b0: add r0, r0, #1                the source byte it read
      3786457228,
      // 2b4: movs r12, r12, lsl #1         C = bit 31
      3785408684,
      // 2b8: mov r12, r12, lsr #1          the offset
      866172928,
      // 2bc: movcc r12, #0                 zero units stay 0
      3818926080,
      // 2c0: mov r3, #0                    bits filled
      3818971136,
      // 2c4: mov lr, #0                    the word
      3784237852,
      // 2c8: orr lr, lr, r12, lsl r3
      3766693890,
      // 2cc: add r3, r3, r2
      3813867552,
      // 2d0: cmp r3, #32
      2759974916,
      // 2d4: strge lr, [r1], #4
      2745229312,
      // 2d8: movge lr, #0
      2745184256,
      // 2dc: movge r3, #0
      3942645752,
      // 2e0: b 0x2c8
      // huff_uncomp_endless (0x13 whose tree walk leaves its table): the real BIOS's walk reads on
      // through memory looking for a leaf; this loop stands in for it, storing nothing.
      3942645758
      // 2e4: b .
    ]
  ]
];
function buildBiosImage() {
  const image = new Uint8Array(BIOS_SIZE);
  const view = new DataView(image.buffer);
  for (const [address, words] of SECTIONS) {
    words.forEach((word, i) => view.setUint32(address + i * 4, word >>> 0, true));
  }
  return image;
}

// node_modules/@gba-kit/gba-emulator/dist/bios.js
function handleSwi(cpu, swiNumber) {
  if (runsInBiosCode(swiNumber)) {
    return null;
  }
  const dispatch2 = swiDispatchCycles(cpu);
  let cycles = 0;
  switch (swiNumber) {
    case 1:
      cycles = swiRegisterRamReset(cpu);
      break;
    case 6:
      cycles = swiDiv(cpu);
      break;
    case 7:
      cycles = swiDivArm(cpu);
      break;
    case 8:
      cycles = swiSqrt(cpu);
      break;
    case 9:
      cycles = swiArcTan(cpu);
      break;
    case 10:
      cycles = swiArcTan2(cpu);
      break;
    case 11:
      cycles = swiCpuSet(cpu);
      break;
    case 12:
      cycles = swiCpuFastSet(cpu);
      break;
    case 13:
      cycles = swiGetBiosChecksum(cpu);
      break;
    case 14:
      cycles = swiBgAffineSet(cpu);
      break;
    case 15:
      cycles = swiObjAffineSet(cpu);
      break;
    case 16:
      cycles = swiBitUnPack(cpu);
      break;
    case 17:
      cycles = lz77Decompress(cpu, false);
      break;
    case 18:
      cycles = lz77Decompress(cpu, true);
      break;
    case 19:
      cycles = swiHuffUnComp(cpu);
      break;
    case 20:
      cycles = rlDecompress(cpu, false);
      break;
    case 21:
      cycles = rlDecompress(cpu, true);
      break;
    case 22:
      cycles = swiDiffUnFilter(cpu, 1, false);
      break;
    case 23:
      cycles = swiDiffUnFilter(cpu, 1, true);
      break;
    case 24:
      cycles = swiDiffUnFilter(cpu, 2, false);
      break;
    case 25:
      cycles = swiSoundBias(cpu);
      break;
    case 31:
      cycles = swiMidiKey2Freq(cpu);
      break;
    default:
      break;
  }
  return cycles === null ? null : dispatch2 + cycles;
}
function readableSource(source) {
  return (source & 234881024) !== 0;
}
function readableRange(source, length) {
  return length !== 0 && readableSource(source) && readableSource(source + (length & 33554431) >>> 0);
}
function copyCheckLength(control) {
  return control << 11 >>> 9;
}
var SWI_DISPATCH_CYCLES = 42;
function swiDispatchCycles(cpu) {
  const numberAddress = cpu.registers[15] - 2 >>> 0;
  return SWI_DISPATCH_CYCLES + cpu.memory.accessCycles(numberAddress, 1, false);
}
var TAKEN = 2;
var STACK_LOAD = 2;
var STACK_STORE = 1;
var BIOS_LOAD = 2;
function loadCycles(memory, address, width) {
  return memory.accessCycles(address, width, false) + 1;
}
function storeCycles(memory, address, width) {
  return memory.accessCycles(address, width, false);
}
function sourceCheckCycles(length) {
  return length === 0 ? 0 : 2;
}
function multiplyWait(value) {
  const v = value | 0;
  if (v >> 8 === 0 || v >> 8 === -1) {
    return 1;
  }
  if (v >> 16 === 0 || v >> 16 === -1) {
    return 2;
  }
  return v >> 24 === 0 || v >> 24 === -1 ? 3 : 4;
}
function divCycles(numerator, denominator) {
  const loops = Math.max(1, Math.clz32(Math.abs(denominator | 0)) - Math.clz32(Math.abs(numerator | 0)));
  return 4 + 13 * loops + 7;
}
function bitwiseSqrt(value) {
  const x = value >>> 0;
  if (x === 0) {
    return { root: 0, r1: 0, r3: 1, cycles: 53 };
  }
  let cycles = 15;
  let upper = x;
  let bound = 1;
  while (bound < upper) {
    upper >>>= 1;
    bound = bound << 1 >>> 0;
    cycles += 6;
  }
  for (; ; ) {
    cycles += 6;
    upper = x;
    let accum = 0;
    let lower = bound;
    for (; ; ) {
      cycles += 5;
      const oldLower = lower;
      if (lower <= upper >>> 1) {
        lower = lower << 1 >>> 0;
      }
      if (oldLower >= upper >>> 1) {
        break;
      }
    }
    for (; ; ) {
      cycles += 8;
      accum = accum << 1 >>> 0;
      if (upper >= lower) {
        accum++;
        upper = upper - lower >>> 0;
      }
      if (lower === bound) {
        break;
      }
      lower >>>= 1;
    }
    const oldBound = bound;
    bound = bound + accum >>> 0 >>> 1;
    if (bound >= oldBound) {
      return { root: oldBound, r1: bound, r3: accum, cycles };
    }
  }
}
function arcTanCycles(tan) {
  const i = tan | 0;
  let cycles = 37 + multiplyWait(Math.imul(i, i));
  const a = -(Math.imul(i, i) >> 14);
  cycles += multiplyWait(Math.imul(169, a));
  let b = (Math.imul(169, a) >> 14) + 912;
  for (const term of ARCTAN_TERMS) {
    cycles += multiplyWait(Math.imul(b, a));
    b = (Math.imul(b, a) >> 14) + term;
  }
  return cycles;
}
var ARCTAN2_AXIS_CYCLES = 28;
var ARCTAN2_CYCLES = 60;
var CPUSET_CYCLES = 47;
var CPUSET_REFUSED_CYCLES = 37;
function cpuSetCycles(memory, src, dst, count, width, fill) {
  const halfword = width === 2 ? 1 : 0;
  const store = storeCycles(memory, dst, width);
  const path = CPUSET_CYCLES + halfword * TAKEN;
  if (fill) {
    return path + 1 + loadCycles(memory, src, width) + count * (4 + halfword + TAKEN + store);
  }
  return path + TAKEN + count * (5 + halfword + TAKEN + loadCycles(memory, src, width) + store);
}
var CPUFASTSET_FIXED_CYCLES = 48;
var CPUFASTSET_REFUSED_CYCLES = 39;
function cpuFastSetCycles(cpu, src, dst, words, fill) {
  const blocks = words >>> 3;
  if (fill) {
    return CPUFASTSET_FIXED_CYCLES + cpu.memory.accessCycles(src, 4, false) + 1 + 7 + blocks * (5 + fastSetBlockCycles(cpu, dst));
  }
  return CPUFASTSET_FIXED_CYCLES + blocks * (7 + fastSetBlockCycles(cpu, src) + fastSetBlockCycles(cpu, dst));
}
function fastSetBlockCycles(cpu, address) {
  return cpu.memory.accessCycles(address, 4, false) + 7 * cpu.memory.accessCycles(address, 4, true);
}
function swiDiv(cpu) {
  const numerator = cpu.registers[0] | 0;
  const denominator = cpu.registers[1] | 0;
  const cycles = divCycles(numerator, denominator);
  if (denominator === 0) {
    cpu.registers[0] = numerator < 0 ? 4294967295 : 1;
    cpu.registers[1] = numerator >>> 0;
    cpu.registers[3] = 1;
    return cycles;
  }
  const quotient = numerator / denominator | 0;
  const remainder = numerator % denominator | 0;
  cpu.registers[0] = quotient >>> 0;
  cpu.registers[1] = remainder >>> 0;
  cpu.registers[3] = Math.abs(quotient) >>> 0;
  return cycles;
}
function swiDivArm(cpu) {
  const temp = cpu.registers[0];
  cpu.registers[0] = cpu.registers[1];
  cpu.registers[1] = temp;
  return swiDiv(cpu);
}
function swiSqrt(cpu) {
  const { root, r1, r3, cycles } = bitwiseSqrt(cpu.registers[0]);
  cpu.registers[0] = root;
  cpu.registers[1] = r1;
  cpu.registers[3] = r3;
  return cycles;
}
function arcTan(tan) {
  const i = tan | 0;
  const a = -(Math.imul(i, i) >> 14);
  let b = (Math.imul(169, a) >> 14) + 912;
  for (const term of ARCTAN_TERMS) {
    b = (Math.imul(b, a) >> 14) + term;
  }
  return { angle: Math.imul(i, b) >> 16, a, b };
}
var ARCTAN_TERMS = [2332, 4022, 5802, 8321, 13905, 41721];
function swiArcTan(cpu) {
  const cycles = arcTanCycles(cpu.registers[0]);
  const { angle, a, b } = arcTan(cpu.registers[0]);
  cpu.registers[0] = angle >>> 0;
  cpu.registers[1] = a >>> 0;
  cpu.registers[3] = b >>> 0;
  return cycles;
}
function swiArcTan2(cpu) {
  const x = cpu.registers[0] | 0;
  const y = cpu.registers[1] | 0;
  cpu.registers[3] = 368;
  if (y === 0) {
    cpu.registers[0] = x >= 0 ? 0 : 32768;
    return ARCTAN2_AXIS_CYCLES + (x >= 0 ? 0 : 3);
  }
  if (x === 0) {
    cpu.registers[0] = y >= 0 ? 16384 : 49152;
    return ARCTAN2_AXIS_CYCLES + (y >= 0 ? 5 : 7);
  }
  let octant;
  if (y >= 0) {
    if (x >= 0 && x >= y) {
      octant = [y, x, 0, false, 0];
    } else if (x < 0 && -x >= y) {
      octant = [y, x, 32768, false, 3];
    } else {
      octant = [x, y, 16384, true, x >= 0 ? 2 : 4];
    }
  } else if (x <= 0 && -x > -y) {
    octant = [y, x, 32768, false, 5];
  } else if (x > 0 && x >= -y) {
    octant = [y, x, 65536, false, 3];
  } else {
    octant = [x, y, 49152, true, x > 0 ? 7 : 3];
  }
  const [numerator, denominator, base, subtract, extra] = octant;
  const ratio = (numerator << 14) / denominator | 0;
  const { angle, a } = arcTan(ratio);
  cpu.registers[0] = (subtract ? base - angle : base + angle) >>> 0;
  cpu.registers[1] = a >>> 0;
  return ARCTAN2_CYCLES + extra + divCycles(numerator << 14, denominator) + arcTanCycles(ratio);
}
function swiCpuSet(cpu) {
  const src = cpu.registers[0] >>> 0;
  const dst = cpu.registers[1] >>> 0;
  const control = cpu.registers[2] >>> 0;
  const count = control & 2097151;
  const fill = (control & 1 << 24) !== 0;
  const word32 = (control & 1 << 26) !== 0;
  cpu.registers[3] = 368;
  const length = copyCheckLength(control);
  if (!readableRange(src, length)) {
    return CPUSET_REFUSED_CYCLES + sourceCheckCycles(length);
  }
  const cycles = cpuSetCycles(cpu.memory, src, dst, count, word32 ? 4 : 2, fill);
  if (word32) {
    const fillValue = cpu.memory.read32(src);
    for (let i = 0; i < count; i++) {
      cpu.memory.write32(dst + i * 4 >>> 0, fill ? fillValue : cpu.memory.read32(src + i * 4 >>> 0));
    }
    cpu.registers[0] = src + (fill ? 4 : count * 4) >>> 0;
    cpu.registers[1] = dst + count * 4 >>> 0;
  } else {
    const load = (address) => cpu.memory.read16(address) >>> (address & 1) * 8;
    const fillValue = load(src);
    for (let i = 0; i < count; i++) {
      cpu.memory.write16(dst + i * 2 >>> 0, fill ? fillValue : load(src + i * 2 >>> 0));
    }
  }
  return cycles;
}
function swiCpuFastSet(cpu) {
  const src = cpu.registers[0] >>> 0;
  const dst = cpu.registers[1] >>> 0;
  const control = cpu.registers[2] >>> 0;
  const count = (control & 2097151) + 7 & ~7;
  const fill = (control & 1 << 24) !== 0;
  const length = copyCheckLength(control);
  if (!readableRange(src, length)) {
    return CPUFASTSET_REFUSED_CYCLES + sourceCheckCycles(length);
  }
  const cycles = cpuFastSetCycles(cpu, src, dst, count, fill);
  const block = new Uint32Array(8);
  block.fill(cpu.memory.read32(src));
  for (let offset = 0; offset < count * 4; offset += 32) {
    if (!fill) {
      for (let i = 0; i < 8; i++) {
        block[i] = cpu.memory.read32(src + offset + i * 4 >>> 0);
      }
    }
    for (let i = 0; i < 8; i++) {
      cpu.memory.write32(dst + offset + i * 4 >>> 0, block[i]);
    }
  }
  if (!fill) {
    cpu.registers[0] = src + count * 4 >>> 0;
  }
  cpu.registers[1] = dst + count * 4 >>> 0;
  cpu.registers[3] = block[1];
  return cycles;
}
var SINE_TABLE = Int16Array.from({ length: 256 }, (_, k) => Math.trunc(Math.sin(k * 2 * Math.PI / 256) * 16384));
function affineMatrix(sx, sy, angle) {
  const step = angle >>> 8 & 255;
  const sin = SINE_TABLE[step];
  const cos = SINE_TABLE[step + 64 & 255];
  return [Math.imul(sx, cos) >> 14, -(Math.imul(sx, sin) >> 14), Math.imul(sy, sin) >> 14, Math.imul(sy, cos) >> 14];
}
var BG_AFFINE_SET_CYCLES = 28;
function swiBgAffineSet(cpu) {
  const memory = cpu.memory;
  let src = cpu.registers[0] >>> 0;
  let dst = cpu.registers[1] >>> 0;
  let cycles = BG_AFFINE_SET_CYCLES;
  for (let count = cpu.registers[2] | 0; count > 0; count--) {
    const ox = memory.read32(src) | 0;
    const oy = memory.read32(src + 4 >>> 0) | 0;
    const cx = toS16(memory.read16(src + 8 >>> 0));
    const cy = toS16(memory.read16(src + 10 >>> 0));
    const sx = toS16(memory.read16(src + 12 >>> 0));
    const sy = toS16(memory.read16(src + 14 >>> 0));
    const angle = memory.read16(src + 16 >>> 0);
    const [pa, pb, pc, pd] = affineMatrix(sx, sy, angle);
    memory.write16(dst, pa & 65535);
    memory.write16(dst + 2 >>> 0, pb & 65535);
    memory.write16(dst + 4 >>> 0, pc & 65535);
    memory.write16(dst + 6 >>> 0, pd & 65535);
    memory.write32(dst + 8 >>> 0, ox - Math.imul(pa, cx) - Math.imul(pb, cy) >>> 0);
    memory.write32(dst + 12 >>> 0, oy - Math.imul(pc, cx) - Math.imul(pd, cy) >>> 0);
    cpu.registers[3] = pa >>> 0;
    cycles += 42 + TAKEN + loadCycles(memory, src + 16 >>> 0, 2) + loadCycles(memory, src + 12 >>> 0, 2) + loadCycles(memory, src + 14 >>> 0, 2) + memory.accessCycles(src, 4, false) + 2 * memory.accessCycles(src + 4 >>> 0, 4, true) + 1 + 2 * BIOS_LOAD + 2 * multiplyWait(sx) + 2 * multiplyWait(sy) + 2 * multiplyWait(-cx) + multiplyWait(cy) + multiplyWait(-cy) + 4 + 2 * storeCycles(memory, dst + 8 >>> 0, 4) + 4 * storeCycles(memory, dst, 2);
    src = src + 20 >>> 0;
    dst = dst + 16 >>> 0;
  }
  cpu.registers[0] = src;
  cpu.registers[1] = dst;
  return cycles;
}
function toS16(v) {
  return v << 16 >> 16;
}
var OBJ_AFFINE_SET_CYCLES = 20;
function swiObjAffineSet(cpu) {
  const memory = cpu.memory;
  let src = cpu.registers[0] >>> 0;
  let dst = cpu.registers[1] >>> 0;
  const stride = cpu.registers[3] >>> 0;
  let cycles = OBJ_AFFINE_SET_CYCLES;
  for (let count = cpu.registers[2] | 0; count > 0; count--) {
    const sx = toS16(memory.read16(src));
    const sy = toS16(memory.read16(src + 2 >>> 0));
    const angle = memory.read16(src + 4 >>> 0);
    cycles += 28 + TAKEN + loadCycles(memory, src + 4 >>> 0, 2) + loadCycles(memory, src, 2) + loadCycles(memory, src + 2 >>> 0, 2) + 2 * BIOS_LOAD + 2 * multiplyWait(sx) + 2 * multiplyWait(sy);
    affineMatrix(sx, sy, angle).forEach((value, k) => {
      const address = dst + k * stride >>> 0;
      memory.write16(address, value & 65535);
      cycles += storeCycles(memory, address, 2);
    });
    src = src + 8 >>> 0;
    dst = dst + stride * 4 >>> 0;
  }
  cpu.registers[0] = src;
  cpu.registers[1] = dst;
  return cycles;
}
var BIT_UNPACK_CYCLES = 59;
var BIT_UNPACK_REFUSED_CYCLES = 43;
function swiBitUnPack(cpu) {
  const memory = cpu.memory;
  let src = cpu.registers[0] >>> 0;
  let dst = cpu.registers[1] >>> 0;
  const infoPtr = cpu.registers[2] >>> 0;
  const srcLength = memory.read16(infoPtr);
  if (!readableRange(src, srcLength)) {
    return BIT_UNPACK_REFUSED_CYCLES + loadCycles(memory, infoPtr, 2) + sourceCheckCycles(srcLength);
  }
  const srcBitWidth = memory.read8(infoPtr + 2 >>> 0);
  if (srcBitWidth === 0) {
    return null;
  }
  const dstBitWidth = memory.read8(infoPtr + 3 >>> 0);
  const dataOffset = memory.read32(infoPtr + 4 >>> 0);
  const addToZero = (dataOffset & 2147483648) !== 0;
  const offsetValue = dataOffset & 2147483647;
  const srcMask = srcBitWidth <= 8 ? 255 >> 8 - srcBitWidth : 0;
  let word = 0;
  let bitsUsed = 0;
  let cycles = BIT_UNPACK_CYCLES + loadCycles(memory, infoPtr, 2) + loadCycles(memory, infoPtr + 2 >>> 0, 1) + 2 * loadCycles(memory, infoPtr + 4 >>> 0, 4) + loadCycles(memory, infoPtr + 3 >>> 0, 1);
  for (let byteIdx = 0; byteIdx < srcLength; byteIdx++) {
    cycles += 7 + loadCycles(memory, src, 1) + 2 + TAKEN;
    const srcByte = memory.read8(src);
    src = src + 1 >>> 0;
    for (let bitPos = 0; bitPos < 8; bitPos += srcBitWidth) {
      cycles += 16 + TAKEN;
      let value = srcByte >>> bitPos & srcMask;
      if (value !== 0 || addToZero) {
        value = value + offsetValue >>> 0;
        cycles += 2 + STACK_LOAD;
      } else {
        cycles += TAKEN;
      }
      word = (word | value << bitsUsed) >>> 0;
      bitsUsed += dstBitWidth;
      if (bitsUsed >= 32) {
        memory.write32(dst, word);
        cycles += 3 + storeCycles(memory, dst, 4);
        dst = dst + 4 >>> 0;
        word = 0;
        bitsUsed = 0;
      } else {
        cycles += TAKEN;
      }
    }
  }
  cpu.registers[0] = src;
  cpu.registers[1] = dst;
  cpu.registers[3] = bitsUsed;
  return cycles;
}
var DecompressorOutput = class {
  #memory;
  #vram;
  #address;
  #held = 0;
  constructor(memory, start, vram) {
    this.#memory = memory;
    this.#address = start;
    this.#vram = vram;
  }
  /** Store the next byte; returns the cycles of the store it makes, if any. */
  put(byte) {
    const address = this.#address;
    this.#address = address + 1 >>> 0;
    if (!this.#vram) {
      this.#memory.write8(address, byte);
      return storeCycles(this.#memory, address, 1);
    }
    if ((address & 1) === 0) {
      this.#held = byte;
      return 0;
    }
    const halfword = (address & ~1) >>> 0;
    this.#memory.write16(halfword, this.#held | byte << 8);
    return storeCycles(this.#memory, halfword, 2);
  }
  /** Whether the next byte completes a store: every byte in WRAM, every odd one in VRAM. */
  get storesNext() {
    return !this.#vram || (this.#address & 1) === 1;
  }
  /** The byte at `address` as a back-reference reads it: VRAM through its aligned halfword. */
  read(address) {
    if (!this.#vram) {
      return this.#memory.read8(address);
    }
    return this.#memory.read16((address & ~1) >>> 0) >>> (address & 1) * 8 & 255;
  }
  /** The next byte's address. */
  get address() {
    return this.#address;
  }
  /** Past the last byte stored: in VRAM, past the last whole halfword (the BIOS's final r1). */
  get end() {
    return this.#vram ? (this.#address & ~1) >>> 0 : this.#address;
  }
  /** The byte VRAM still holds back when the count is odd, which the BIOS leaves in r3. */
  get heldByte() {
    return this.#vram && this.#address & 1 ? this.#held : 0;
  }
};
var LZ77_CYCLES = 35;
var LZ77_REFUSED_CYCLES = 32;
var LZ77_VRAM_CYCLES = 45;
var LZ77_VRAM_REFUSED_CYCLES = 42;
function lz77Decompress(cpu, vram) {
  const memory = cpu.memory;
  const header = cpu.registers[0] >>> 0;
  let src = header + 4 >>> 0;
  let remaining = memory.read32(header) >>> 8;
  let cycles = loadCycles(memory, header, 4) + sourceCheckCycles(remaining);
  if (vram) {
    cpu.registers[3] = 0;
  }
  if (!readableRange(src, remaining)) {
    cpu.registers[0] = src;
    return cycles + (vram ? LZ77_VRAM_REFUSED_CYCLES : LZ77_REFUSED_CYCLES);
  }
  cycles += vram ? LZ77_VRAM_CYCLES : LZ77_CYCLES;
  const output = new DecompressorOutput(memory, cpu.registers[1] >>> 0, vram);
  while (remaining > 0) {
    cycles += 4 + loadCycles(memory, src, 1);
    const flags = memory.read8(src);
    src = src + 1 >>> 0;
    for (let i = 7; i >= 0 && remaining > 0; i--) {
      cycles += 4 + 3 + TAKEN;
      if (flags >> i & 1) {
        cycles += TAKEN + (vram ? 13 : 10) + 2 * loadCycles(memory, src, 1) + loadCycles(memory, src + 1 >>> 0, 1) - TAKEN;
        const byte1 = memory.read8(src);
        const byte2 = memory.read8(src + 1 >>> 0);
        src = src + 2 >>> 0;
        const length = (byte1 >> 4 & 15) + 3;
        let from = output.address - ((byte1 & 15) << 8 | byte2) - 1 >>> 0;
        for (let j = 0; j < length; j++) {
          cycles += vram ? 18 + TAKEN + loadCycles(memory, (from & ~1) >>> 0, 2) : 4 + TAKEN + loadCycles(memory, from, 1);
          cycles += output.put(output.read(from));
          from = from + 1 >>> 0;
        }
        remaining -= length;
      } else {
        cycles += (vram ? 8 : 4) + TAKEN + loadCycles(memory, src, 1);
        cycles += output.put(memory.read8(src));
        src = src + 1 >>> 0;
        remaining--;
      }
    }
    if (remaining > 0) {
      cycles += 2 + TAKEN;
    }
  }
  cpu.registers[0] = src;
  cpu.registers[1] = output.end;
  if (vram) {
    cpu.registers[3] = output.heldByte;
  }
  return cycles;
}
var RL_CYCLES = 44;
var RL_REFUSED_CYCLES = 42;
var RL_VRAM_CYCLES = 48;
var RL_VRAM_REFUSED_CYCLES = 45;
function rlDecompress(cpu, vram) {
  const memory = cpu.memory;
  const header = cpu.registers[0] >>> 0;
  let src = header + 4 >>> 0;
  let remaining = memory.read32(header) >>> 8;
  let cycles = loadCycles(memory, header, 4) + sourceCheckCycles(remaining);
  cpu.registers[3] = 368;
  if (!readableRange(src, remaining)) {
    cpu.registers[0] = src;
    return cycles + (vram ? RL_VRAM_REFUSED_CYCLES : RL_REFUSED_CYCLES);
  }
  cycles += vram ? RL_VRAM_CYCLES : RL_CYCLES;
  const output = new DecompressorOutput(memory, cpu.registers[1] >>> 0, vram);
  const put = (byte) => {
    if (!vram) {
      return output.put(byte);
    }
    const stores = output.storesNext;
    const store = output.put(byte);
    return stores ? 3 + store : TAKEN;
  };
  while (remaining > 0) {
    cycles += (vram ? 11 + STACK_STORE + 2 * STACK_LOAD : 8) + loadCycles(memory, src, 1) + 1;
    const flag = memory.read8(src);
    src = src + 1 >>> 0;
    if (flag & 128) {
      const length = (flag & 127) + 3;
      cycles += TAKEN + (vram ? 5 + STACK_STORE : 4) + loadCycles(memory, src, 1);
      const data = memory.read8(src);
      src = src + 1 >>> 0;
      for (let i = 0; i < length; i++) {
        cycles += (vram ? 9 + STACK_LOAD : 4) + TAKEN + put(data);
      }
      remaining -= length;
    } else {
      const length = (flag & 127) + 1;
      cycles += 2;
      for (let i = 0; i < length; i++) {
        cycles += (vram ? 10 : 6) + TAKEN + loadCycles(memory, src, 1) + put(memory.read8(src));
        src = src + 1 >>> 0;
      }
      remaining -= length;
    }
  }
  cpu.registers[0] = src;
  cpu.registers[1] = output.end;
  return cycles;
}
var HUFF_CYCLES = 61;
var HUFF_REFUSED_CYCLES = 44;
var HUFF_WALK_LIMIT = 512;
function swiHuffUnComp(cpu) {
  const memory = cpu.memory;
  const src = cpu.registers[0] >>> 0;
  let dst = cpu.registers[1] >>> 0;
  if (!readableSource(src)) {
    return HUFF_REFUSED_CYCLES;
  }
  const header = memory.read32(src);
  const bits2 = header & 15;
  const leavesPerWord = (bits2 & 7) + 4;
  let remaining = header >>> 8;
  const root = src + 5 >>> 0;
  let stream = src + 4 + (memory.read8(src + 4 >>> 0) + 1) * 2 >>> 0;
  let cycles = HUFF_CYCLES + loadCycles(memory, src, 1) + STACK_STORE + loadCycles(memory, src, 4) + loadCycles(memory, src + 4 >>> 0, 1);
  let node = root;
  let word = 0;
  let leaves = 0;
  let walk = 0;
  while (remaining > 0) {
    cycles += 4 + loadCycles(memory, stream, 4);
    const rotate = (stream & 3) * 8;
    const aligned = memory.read32((stream & ~3) >>> 0);
    let bitstream = (aligned >>> rotate | aligned << 32 - rotate) >>> 0;
    stream = stream + 4 >>> 0;
    let bit2 = 0;
    for (; bit2 < 32; bit2++) {
      cycles += 16 + 2 * loadCycles(memory, node, 1);
      const right = bitstream >>> 31;
      bitstream = bitstream << 1 >>> 0;
      const flags = memory.read8(node);
      const child = (node & ~1) + ((flags & 63) + 1) * 2 + right >>> 0;
      if ((flags << right & 128) === 0) {
        cycles += TAKEN;
        node = child;
        if (++walk === HUFF_WALK_LIMIT) {
          cpu.registers[0] = stream;
          cpu.registers[1] = dst;
          return null;
        }
      } else {
        cycles += 13 + loadCycles(memory, child, 1) + STACK_LOAD;
        const leaf = memory.read8(child);
        word = (word >>> bits2 | (bits2 === 0 ? 0 : leaf << 32 - bits2)) >>> 0;
        node = root;
        walk = 0;
        if (++leaves === leavesPerWord) {
          memory.write32(dst, word);
          cycles += storeCycles(memory, dst, 4);
          dst = dst + 4 >>> 0;
          remaining -= 4;
          leaves = 0;
        }
      }
      cycles += 3 + TAKEN;
      if (remaining <= 0) {
        cycles += 1;
        break;
      }
    }
    if (bit2 === 32) {
      cycles += 2 + TAKEN;
    }
  }
  cpu.registers[0] = stream;
  cpu.registers[1] = dst;
  cpu.registers[3] = word;
  return cycles;
}
var DIFF_CYCLES = 37;
var DIFF_REFUSED_CYCLES = 35;
var DIFF8_VRAM_CYCLES = 44;
var DIFF8_VRAM_REFUSED_CYCLES = 42;
function swiDiffUnFilter(cpu, unitBytes, vram) {
  const memory = cpu.memory;
  const header = cpu.registers[0] >>> 0;
  let src = header + 4 >>> 0;
  const size = memory.read32(header) >>> 8;
  let cycles = loadCycles(memory, header, 4) + sourceCheckCycles(size);
  cpu.registers[3] = unitBytes === 1 ? 368 : 2980;
  if (!readableRange(src, size)) {
    cpu.registers[0] = src;
    return cycles + (vram ? DIFF8_VRAM_REFUSED_CYCLES : DIFF_REFUSED_CYCLES);
  }
  cycles += vram ? DIFF8_VRAM_CYCLES : DIFF_CYCLES;
  let dst = cpu.registers[1] >>> 0;
  const output = new DecompressorOutput(memory, dst, vram);
  let unit = 0;
  for (let remaining = size; remaining > 0; remaining -= unitBytes) {
    const first = remaining === size;
    cycles += loadCycles(memory, src, unitBytes) + (first ? 4 : vram ? 13 : 10);
    if (unitBytes === 1) {
      unit = unit + memory.read8(src) & 255;
      const stores = output.storesNext;
      const store = output.put(unit);
      cycles += !vram || first ? store : stores ? 4 + store + TAKEN : TAKEN;
    } else {
      const difference = memory.read16(src);
      unit = unit + difference & 65535;
      memory.write16(dst, unit);
      cycles += storeCycles(memory, dst, 2);
      dst = dst + 2 >>> 0;
      if (!first) {
        cpu.registers[3] = difference;
      }
    }
    src = src + unitBytes >>> 0;
  }
  cpu.registers[0] = src;
  cpu.registers[1] = unitBytes === 1 ? output.end : dst;
  return cycles;
}
var REGISTER_RAM_RESET_FIXED_CYCLES = 140;
var CLEAR_AREA_SETUP_CYCLES = 64;
var RESET_SERIAL_CYCLES = 154;
var RESET_SOUND_CYCLES = 203;
var RESET_OTHER_REGISTERS_CYCLES = 410;
var RESET_AREAS = [
  [1, 33554432, 262144],
  // EWRAM
  [2, 50331648, 32256],
  // IWRAM, short of the top 0x200 bytes: the stacks and BIOS vectors
  [4, 83886080, 1024],
  // palette
  [8, 100663296, 98304],
  // VRAM
  [16, 117440512, 1024]
  // OAM
];
function swiRegisterRamReset(cpu) {
  const flags = cpu.registers[0];
  const memory = cpu.memory;
  const zeroWords = (first, last) => {
    for (let address = first; address <= last; address += 4) {
      memory.write32(address, 0);
    }
  };
  let cycles = REGISTER_RAM_RESET_FIXED_CYCLES;
  memory.write16(MMIO.DISPCNT, 128);
  for (const [bit2, start, bytes] of RESET_AREAS) {
    if (flags & bit2) {
      zeroWords(start, start + bytes - 4);
      cycles += CLEAR_AREA_SETUP_CYCLES + bytes / 32 * (5 + fastSetBlockCycles(cpu, start));
    }
  }
  if (flags & 128) {
    zeroWords(MMIO.IE, MMIO.IE + 28);
    memory.write16(MMIO.IF, 65535);
    memory.write8(67109904, 255);
    zeroWords(MMIO.DISPSTAT, MMIO.BLDY + 8);
    zeroWords(MMIO.DMA0SAD, MMIO.DMA3CNT_L + 32);
    zeroWords(MMIO.TM0CNT_L, MMIO.TM3CNT_L);
    memory.write32(MMIO.KEYINPUT, 0);
    for (const identity of [MMIO.BG2PA, MMIO.BG3PA, MMIO.BG2PD, MMIO.BG3PD]) {
      memory.write16(identity, 256);
    }
    cycles += RESET_OTHER_REGISTERS_CYCLES;
  }
  if (flags & 32) {
    zeroWords(MMIO.SIODATA32 - 16, MMIO.SIODATA8 + 2);
    memory.write16(MMIO.RCNT, 32768);
    memory.write8(MMIO.JOYCNT, 7);
    zeroWords(MMIO.JOYCNT, MMIO.JOY_TRANS + 8);
    cycles += RESET_SERIAL_CYCLES;
  } else {
    memory.write16(67109140, 32768);
    memory.write8(MMIO.SIODATA32, 7);
  }
  if (flags & 64) {
    memory.write8(MMIO.SOUNDCNT_X, 0);
    memory.write8(MMIO.SOUNDCNT_X, 128);
    memory.write32(MMIO.SOUNDCNT_L, 2282618880);
    memory.write16(MMIO.SOUNDBIAS, memory.read16(MMIO.SOUNDBIAS) & 1023);
    for (const playing of [112, 0]) {
      memory.write8(MMIO.SOUND3CNT_L, playing);
      zeroWords(MMIO.WAVE_RAM, MMIO.WAVE_RAM + 28);
    }
    memory.write8(MMIO.SOUNDCNT_X, 0);
    cycles += RESET_SOUND_CYCLES;
  }
  return cycles;
}
var GET_BIOS_CHECKSUM_CYCLES = 40965;
function swiGetBiosChecksum(cpu) {
  cpu.registers[0] = 3131971711;
  cpu.registers[1] = 1;
  cpu.registers[3] = 16384;
  return GET_BIOS_CHECKSUM_CYCLES;
}
var SOUND_BIAS_UP_CYCLES = 25;
var SOUND_BIAS_UP_STEP_CYCLES = 62;
var SOUND_BIAS_DOWN_CYCLES = 27;
var SOUND_BIAS_DOWN_STEP_CYCLES = 61;
function swiSoundBias(cpu) {
  const bias = cpu.memory.read16(MMIO.SOUNDBIAS);
  const level = bias & 1022;
  let target;
  let cycles;
  if (cpu.registers[0]) {
    target = Math.max(level, 512);
    cycles = SOUND_BIAS_UP_CYCLES + (target - level) / 2 * SOUND_BIAS_UP_STEP_CYCLES;
  } else {
    target = 0;
    cycles = SOUND_BIAS_DOWN_CYCLES + level / 2 * SOUND_BIAS_DOWN_STEP_CYCLES;
  }
  cpu.memory.write16(MMIO.SOUNDBIAS, bias & ~1022 | target);
  cpu.registers[1] = target;
  cpu.registers[3] = MMIO.SOUNDBIAS;
  return cycles;
}
var SCALE_TABLE = Uint8Array.from({ length: 180 }, (_, key) => 14 - Math.floor(key / 12) << 4 | key % 12);
var FREQ_TABLE = Uint32Array.of(2147483648, 2275179671, 2410468894, 2553802834, 2705659852, 2866546760, 3037000500, 3217589947, 3408917802, 3611622603, 3826380858, 4053909305);
function multiplyHigh(a, b) {
  return Number(BigInt(a >>> 0) * BigInt(b >>> 0) >> 32n);
}
function keyRate(key) {
  const entry = SCALE_TABLE[key];
  return FREQ_TABLE[entry & 15] >>> (entry >> 4);
}
var MIDI_KEY_2_FREQ_CYCLES = 102;
function swiMidiKey2Freq(cpu) {
  const freq = cpu.memory.read32(cpu.registers[0] + 4 >>> 0);
  let key = cpu.registers[1] & 255;
  let fine = (cpu.registers[2] & 255) << 24;
  if (key > 178) {
    key = 178;
    fine = 4278190080;
  }
  const low = keyRate(key);
  const high = keyRate(key + 1);
  cpu.registers[0] = multiplyHigh(freq, low + multiplyHigh(high - low >>> 0, fine >>> 0) >>> 0) >>> 0;
  return MIDI_KEY_2_FREQ_CYCLES;
}

// node_modules/@gba-kit/gba-emulator/dist/display-status.js
var DISPSTAT = 4;
var VCOUNT = 6;
var VBLANK_FLAG = 1 << 0;
var HBLANK_FLAG = 1 << 1;
var VCOUNT_FLAG = 1 << 2;
var VBLANK_IRQ = 1 << 3;
var HBLANK_IRQ = 1 << 4;
var VCOUNT_IRQ = 1 << 5;
var DISPSTAT_WRITABLE = 65336;
var DISPSTAT_READABLE = 65343;
var LAST_SCANLINE = 227;
var DisplayStatus = class {
  #io;
  #interrupts;
  constructor(io, interrupts) {
    this.#io = io;
    this.#interrupts = interrupts;
  }
  /** DISPSTAT as the CPU reads it. */
  readDispstat() {
    return (this.#io[DISPSTAT] | this.#io[DISPSTAT + 1] << 8) & DISPSTAT_READABLE;
  }
  /**
   * A CPU write to DISPSTAT: the flags in bits 0-2 keep their state, and the new LYC is compared
   * with the current line at once, so a match raises the V-count IRQ without waiting for the next
   * line (mGBA GBAVideoWriteDISPSTAT).
   */
  writeDispstat(value) {
    const flags = this.#io[DISPSTAT] & (VBLANK_FLAG | HBLANK_FLAG | VCOUNT_FLAG);
    this.#store(value & DISPSTAT_WRITABLE | flags);
    this.#compareVcount();
  }
  /** VCOUNT: the line the LCD is on, 0-227. */
  readVcount() {
    return this.#io[VCOUNT];
  }
  /**
   * The LCD moved to `line` at the cycle `at`: VCOUNT follows, the VBlank flag clears on the last
   * line, and the V-count comparison runs for the new line, line 0 included.
   */
  setScanline(line, at) {
    this.#io[VCOUNT] = line;
    this.#io[VCOUNT + 1] = 0;
    if (line === LAST_SCANLINE) {
      this.#store(this.readDispstat() & ~VBLANK_FLAG);
    }
    this.#compareVcount(at);
  }
  /** Line 160 began at the cycle `at`: the VBlank flag sets and the VBlank IRQ is requested when enabled. */
  enterVBlank(at) {
    const stat = this.readDispstat() | VBLANK_FLAG;
    this.#store(stat);
    if (stat & VBLANK_IRQ) {
      this.#interrupts.requestInterrupt(IrqFlag.VBlank, at);
    }
  }
  /** HBlank began at the cycle `at`: the HBlank flag sets and the HBlank IRQ is requested when enabled. */
  enterHBlank(at) {
    const stat = this.readDispstat() | HBLANK_FLAG;
    this.#store(stat);
    if (stat & HBLANK_IRQ) {
      this.#interrupts.requestInterrupt(IrqFlag.HBlank, at);
    }
  }
  /** HBlank ended. */
  leaveHBlank() {
    this.#store(this.readDispstat() & ~HBLANK_FLAG);
  }
  /**
   * The V-count flag reads 1 while VCOUNT equals LYC. The IRQ is edge-triggered: it is requested
   * when the flag goes from 0 to 1 with the IRQ enabled (NanoBoyAdvance UpdateVerticalCounterFlag).
   */
  #compareVcount(at) {
    const stat = this.readDispstat();
    if (this.#io[VCOUNT] !== stat >>> 8) {
      this.#store(stat & ~VCOUNT_FLAG);
      return;
    }
    if (stat & VCOUNT_FLAG) {
      return;
    }
    this.#store(stat | VCOUNT_FLAG);
    if (stat & VCOUNT_IRQ) {
      this.#interrupts.requestInterrupt(IrqFlag.VCount, at);
    }
  }
  #store(stat) {
    this.#io[DISPSTAT] = stat & 255;
    this.#io[DISPSTAT + 1] = stat >>> 8 & 255;
  }
};

// node_modules/@gba-kit/gba-emulator/dist/dma.js
var ZERO_ORIGIN = { pc: 0, instructionAddress: 0, thumb: false };
var DMA_START_DELAY = 3;
var RUN_EDGE_CYCLES = 1;
var CARTRIDGE_BASE = 134217728;
var SRAM_BASE = 234881024;
var READABLE_BASE = 33554432;
var FIFO_UNITS = 4;
var CAPTURE_FIRST_LINE = 2;
var CAPTURE_END_LINE = 162;
var DMA_EVENT_IDS = [EventId.Dma0, EventId.Dma1, EventId.Dma2, EventId.Dma3];
var DMA_IRQ_FLAGS = [IrqFlag.Dma0, IrqFlag.Dma1, IrqFlag.Dma2, IrqFlag.Dma3];
var DmaController = class {
  #channels = [];
  #scheduler;
  #interrupts;
  #memory;
  /** The channels that asked for the bus and have units left, bit n for DMAn. */
  #waiting = 0;
  /** Whether a run holds the bus: it has spent the internal cycle it begins with. */
  #running = false;
  /** The channel that moved the run's last unit, -1 before the first. */
  #current = -1;
  /** Whether that channel has made its nonsequential game pak access since it took the bus. */
  #gamePakAccessed = false;
  /** Whether the run is moving units now; a channel that asks then waits for the next unit. */
  #moving = false;
  /** The unit the run last moved, as the bus carried it: a halfword on both halves. */
  #busValue = 0;
  constructor(scheduler, interrupts) {
    this.#scheduler = scheduler;
    this.#interrupts = interrupts;
    for (let i = 0; i < 4; i++) {
      this.#channels.push({
        srcAddr: 0,
        dstAddr: 0,
        srcLatch: 0,
        dstLatch: 0,
        wordCount: 0,
        wordCountLatch: 0,
        dstControl: DmaAddrControl.Increment,
        srcControl: DmaAddrControl.Increment,
        repeat: false,
        wordSize: false,
        startTiming: DmaStartTiming.Immediately,
        gamePakDrq: false,
        irqEnable: false,
        enabled: false,
        startOrigin: ZERO_ORIGIN,
        latch: 0
      });
    }
  }
  /** Set memory access functions (called during system bus setup to break circular dep) */
  setMemoryAccess(memory) {
    this.#memory = memory;
  }
  /** DMAx_SAD as last written. The register is write-only: the CPU reads open bus there, a debugger reads this. */
  readSrcLatch(index) {
    return this.#channels[index].srcLatch;
  }
  /** DMAx_DAD as last written (write-only, like DMAx_SAD). */
  readDstLatch(index) {
    return this.#channels[index].dstLatch;
  }
  /** DMAx_CNT_L as last written (write-only: the CPU reads 0 there). */
  readWordCountLatch(index) {
    return this.#channels[index].wordCountLatch;
  }
  /** Write source address (DMAx_SAD) — 27-bit for DMA0, 28-bit for DMA1-3 */
  writeSrcAddr(index, value) {
    const mask = index === 0 ? 134217727 : 268435455;
    this.#channels[index].srcLatch = value & mask;
  }
  /** Write destination address (DMAx_DAD) — 27-bit for DMA0-2, 28-bit for DMA3 */
  writeDstAddr(index, value) {
    const mask = index === 3 ? 268435455 : 134217727;
    this.#channels[index].dstLatch = value & mask;
  }
  /** Write word count (DMAx_CNT_L) */
  writeWordCount(index, value) {
    const mask = index === 3 ? 65535 : 16383;
    this.#channels[index].wordCountLatch = value & mask;
  }
  /** Read control register (DMAx_CNT_H) */
  readControl(index) {
    const ch = this.#channels[index];
    return (ch.dstControl & 3) << 5 | (ch.srcControl & 3) << 7 | (ch.repeat ? 1 << 9 : 0) | (ch.wordSize ? 1 << 10 : 0) | (ch.gamePakDrq ? 1 << 11 : 0) | (ch.startTiming & 3) << 12 | (ch.irqEnable ? 1 << 14 : 0) | (ch.enabled ? 1 << 15 : 0);
  }
  /**
   * Write control register (DMAx_CNT_H). The control bits take effect at once; the internal
   * counters reload, and an immediate transfer starts, only when the write sets a clear enable bit
   * (mGBA dma.c GBADMAWriteCNT_HI, `!wasEnabled`), so rewriting a running channel's control leaves
   * its addresses and count where the transfer has brought them.
   */
  writeControl(index, value) {
    const ch = this.#channels[index];
    const wasEnabled = ch.enabled;
    ch.dstControl = value >> 5 & 3;
    ch.srcControl = value >> 7 & 3;
    ch.repeat = (value & 1 << 9) !== 0;
    ch.wordSize = (value & 1 << 10) !== 0;
    ch.gamePakDrq = index === 3 && (value & 1 << 11) !== 0;
    ch.startTiming = value >> 12 & 3;
    ch.irqEnable = (value & 1 << 14) !== 0;
    ch.enabled = (value & 1 << 15) !== 0;
    if (!wasEnabled && ch.enabled) {
      ch.startOrigin = this.#memory?.getOrigin?.() ?? ZERO_ORIGIN;
      const alignMask = ch.wordSize || this.#isSoundFifo(index) ? ~3 : ~1;
      ch.srcAddr = (ch.srcLatch & alignMask) >>> 0;
      ch.dstAddr = (ch.dstLatch & alignMask) >>> 0;
      ch.wordCount = this.#unitsPerTransfer(index);
      if (ch.startTiming === DmaStartTiming.Immediately) {
        this.#scheduleTransfer(index, this.#scheduler.currentCycle);
      }
    } else if (wasEnabled && !ch.enabled) {
      this.#scheduler.cancel(DMA_EVENT_IDS[index]);
      this.#waiting &= ~(1 << index);
    }
  }
  /**
   * What the data bus carries after a channel moved a unit, until the CPU drives it again: an
   * open-bus read while a DMA runs, and in the instruction right after it, returns this (mGBA
   * dma.c GBADMAService sets `gba->bus` after every unit; memory.c GBALoadBad; mgba-suite Misc
   * edge "DMA Prefetch").
   */
  get busValue() {
    return this.#busValue;
  }
  /** What a transfer moves: CNT_L units, 0 meaning the most there are, and always 4 words for a sound FIFO. */
  #unitsPerTransfer(index) {
    if (this.#isSoundFifo(index)) {
      return FIFO_UNITS;
    }
    const count = this.#channels[index].wordCountLatch;
    return count === 0 ? index === 3 ? 65536 : 16384 : count;
  }
  /** Trigger the DMA channels waiting for `timing`, which occurred at the cycle `at`. */
  trigger(timing, at) {
    for (let i = 0; i < 4; i++) {
      const ch = this.#channels[i];
      if (ch.enabled && ch.startTiming === timing) {
        this.#scheduleTransfer(i, at);
      }
    }
  }
  /**
   * The sound FIFO at `fifoAddress` (FIFO_A or FIFO_B) asks for data: the DMA1 or DMA2 in Special
   * timing whose destination is that FIFO moves 4 words into it (GBATEK "Sound DMA": the
   * destination "must be FIFO_A (040000A0h) or FIFO_B (040000A4h)"; mGBA audio.c
   * GBAAudioScheduleFifoDma binds the FIFO to the channel by its destination).
   */
  requestSoundFifo(fifoAddress) {
    for (let i = 1; i <= 2; i++) {
      const ch = this.#channels[i];
      if (ch.enabled && ch.startTiming === DmaStartTiming.Special && ch.dstAddr === fifoAddress) {
        this.#requestBus(i);
        return;
      }
    }
  }
  /**
   * The LCD began `line` at the cycle `at`. DMA3 in Special timing is video capture: it starts a
   * transfer as each line from 2 to 161 begins, and the hardware clears its enable bit when VCOUNT
   * reaches 162 (GBATEK "Video Capture Mode"; NanoBoyAdvance ppu.cc UpdateVideoTransferDMA).
   */
  triggerVideoCapture(line, at) {
    const ch = this.#channels[3];
    if (!ch.enabled || ch.startTiming !== DmaStartTiming.Special) {
      return;
    }
    if (line >= CAPTURE_FIRST_LINE && line < CAPTURE_END_LINE) {
      this.#scheduleTransfer(3, at);
    } else if (line === CAPTURE_END_LINE) {
      ch.enabled = false;
      this.#scheduler.cancel(DMA_EVENT_IDS[3]);
      this.#waiting &= ~(1 << 3);
    }
  }
  /** DMA1 and DMA2 in Special timing serve the sound FIFOs. */
  #isSoundFifo(index) {
    return (index === 1 || index === 2) && this.#channels[index].startTiming === DmaStartTiming.Special;
  }
  #scheduleTransfer(index, triggeredAt) {
    this.#scheduler.scheduleAt(DMA_EVENT_IDS[index], triggeredAt + DMA_START_DELAY, () => this.#onStart(index));
  }
  /**
   * Observer for each transfer as its start delay ends (an event log's DMA rows). Sound FIFO
   * transfers ask for the bus directly from `requestSoundFifo` and bypass it.
   */
  onTransfer = null;
  /** A triggered channel's start delay has passed: it asks for the bus. */
  #onStart(index) {
    const ch = this.#channels[index];
    this.onTransfer?.(index, {
      source: ch.srcAddr >>> 0,
      destination: ch.dstAddr >>> 0,
      count: ch.wordCount,
      wordSize: ch.wordSize ? 4 : 2,
      timing: ch.startTiming,
      origin: ch.startOrigin
    });
    this.#requestBus(index);
  }
  /** Channel `index` waits for the bus; the run serves it once no higher-priority channel waits. */
  #requestBus(index) {
    this.#waiting |= 1 << index;
    if (!this.#moving) {
      this.#run();
    }
  }
  /**
   * Hold the bus and move units, each for the highest-priority waiting channel, until none is
   * left. When an event comes due the run pauses after the current unit and resumes as its own
   * `DmaResume` event, after the events already due.
   */
  #run() {
    const memory = this.#memory;
    if (!memory) {
      return;
    }
    const scheduler = this.#scheduler;
    scheduler.cancel(EventId.DmaResume);
    this.#moving = true;
    if (!this.#running) {
      this.#running = true;
      this.#current = -1;
      this.#idle(memory, RUN_EDGE_CYCLES);
    }
    let moved = false;
    let source = -1;
    for (; ; ) {
      const waiting = this.#waiting;
      if (waiting === 0) {
        this.#idle(memory, RUN_EDGE_CYCLES);
        this.#running = false;
        break;
      }
      if (moved && scheduler.nextEventCycle <= scheduler.currentCycle) {
        scheduler.scheduleAt(EventId.DmaResume, scheduler.currentCycle, () => this.#run());
        break;
      }
      const index = 31 - Math.clz32(waiting & -waiting);
      const ch = this.#channels[index];
      if (!ch.enabled) {
        this.#waiting &= ~(1 << index);
        continue;
      }
      if (index !== this.#current) {
        this.#current = index;
        this.#gamePakAccessed = false;
      }
      if (index !== source) {
        source = index;
        memory.setDmaSource?.(index, ch.startOrigin);
      }
      this.#moveUnit(index, ch, memory);
      moved = true;
      if (--ch.wordCount === 0) {
        this.#waiting &= ~(1 << index);
        this.#onTransferComplete(index);
      }
    }
    memory.clearDmaSource?.();
    this.#moving = false;
  }
  /** Cycles in which the run holds the bus without an access. */
  #idle(memory, cycles) {
    memory.idle(cycles);
    this.#scheduler.advance(cycles);
  }
  /**
   * Move one unit from the channel's source to its destination through its latch, the read then
   * the write, each moving the clock by its cycles. A 16-bit read fills both halves of the latch,
   * and a 16-bit write takes the half the destination's bit 1 selects (mGBA GBADMAService,
   * `info->latch >> (8 * (dest & 2))`). A sound FIFO channel moves words to its fixed FIFO.
   */
  #moveUnit(index, ch, memory) {
    const fifo = this.#isSoundFifo(index);
    const step = fifo || ch.wordSize ? 4 : 2;
    const src = ch.srcAddr >>> 0;
    const dst = ch.dstAddr >>> 0;
    let srcSequential = true;
    let dstSequential = true;
    if (!this.#gamePakAccessed) {
      if (src >= CARTRIDGE_BASE) {
        srcSequential = false;
        this.#gamePakAccessed = true;
      } else if (dst >= CARTRIDGE_BASE) {
        dstSequential = false;
        this.#gamePakAccessed = true;
      }
    }
    const scheduler = this.#scheduler;
    scheduler.advance(memory.dataCycles(src, step, srcSequential));
    if (src >= READABLE_BASE) {
      if (step === 4) {
        ch.latch = memory.read32(src) >>> 0;
      } else {
        const value = memory.read16(src) & 65535;
        ch.latch = (value | value << 16) >>> 0;
      }
    }
    scheduler.advance(memory.dataCycles(dst, step, dstSequential));
    if (step === 4) {
      memory.write32(dst, ch.latch);
      this.#busValue = ch.latch;
    } else {
      memory.write16(dst, ch.latch >>> (dst & 2) * 8 & 65535);
      this.#busValue = (ch.latch & 65535 | ch.latch << 16) >>> 0;
    }
    ch.srcAddr = this.#nextSource(ch.srcAddr, ch.srcControl, step);
    if (!fifo) {
      ch.dstAddr = this.#nextAddress(ch.dstAddr, ch.dstControl, step);
    }
  }
  /** A transfer moved its last unit: its IRQ, then a repeat reloads it for the next trigger. */
  #onTransferComplete(index) {
    const ch = this.#channels[index];
    if (ch.irqEnable) {
      this.#interrupts.requestInterrupt(DMA_IRQ_FLAGS[index]);
    }
    if (ch.repeat && ch.startTiming !== DmaStartTiming.Immediately) {
      ch.wordCount = this.#unitsPerTransfer(index);
      if (ch.dstControl === DmaAddrControl.IncrementReload && !this.#isSoundFifo(index)) {
        ch.dstAddr = (ch.dstLatch & (ch.wordSize ? ~3 : ~1)) >>> 0;
      }
    } else {
      ch.enabled = false;
    }
  }
  /** The source address after a unit: a source in the game pak ROM increments whatever SAD control says (mGBA dma.c). */
  #nextSource(addr, control, step) {
    if (addr >>> 0 >= CARTRIDGE_BASE && addr >>> 0 < SRAM_BASE) {
      return addr + step;
    }
    return this.#nextAddress(addr, control, step);
  }
  #nextAddress(addr, control, step) {
    switch (control) {
      case DmaAddrControl.Increment:
      case DmaAddrControl.IncrementReload:
        return addr + step;
      case DmaAddrControl.Decrement:
        return addr - step;
      case DmaAddrControl.Fixed:
        return addr;
    }
  }
  /** After a snapshot restore: a transfer that was scheduled keeps its cycle and gets its callback back. */
  reattachEvents() {
    for (let i = 0; i < 4; i++) {
      const id = DMA_EVENT_IDS[i];
      if (this.#scheduler.isScheduled(id)) {
        this.#scheduler.reattach(id, () => this.#onStart(i));
      }
    }
    if (this.#scheduler.isScheduled(EventId.DmaResume)) {
      this.#scheduler.reattach(EventId.DmaResume, () => this.#run());
    }
  }
  /** Serialize to a plain snapshot. */
  serialize() {
    return {
      channels: this.#channels.map((ch) => ({
        srcAddr: ch.srcAddr,
        dstAddr: ch.dstAddr,
        srcLatch: ch.srcLatch,
        dstLatch: ch.dstLatch,
        wordCount: ch.wordCount,
        wordCountLatch: ch.wordCountLatch,
        dstControl: ch.dstControl,
        srcControl: ch.srcControl,
        repeat: ch.repeat,
        wordSize: ch.wordSize,
        startTiming: ch.startTiming,
        gamePakDrq: ch.gamePakDrq,
        irqEnable: ch.irqEnable,
        enabled: ch.enabled,
        latch: ch.latch
      })),
      waiting: this.#waiting,
      running: this.#running,
      current: this.#current,
      gamePakAccessed: this.#gamePakAccessed,
      busValue: this.#busValue
    };
  }
  /** Restore from a snapshot. */
  deserialize(snap) {
    for (let i = 0; i < 4; i++) {
      const ch = this.#channels[i];
      const s = snap.channels[i];
      ch.srcAddr = s.srcAddr;
      ch.dstAddr = s.dstAddr;
      ch.srcLatch = s.srcLatch;
      ch.dstLatch = s.dstLatch;
      ch.wordCount = s.wordCount;
      ch.wordCountLatch = s.wordCountLatch;
      ch.dstControl = s.dstControl;
      ch.srcControl = s.srcControl;
      ch.repeat = s.repeat;
      ch.wordSize = s.wordSize;
      ch.startTiming = s.startTiming;
      ch.gamePakDrq = s.gamePakDrq ?? false;
      ch.irqEnable = s.irqEnable;
      ch.enabled = s.enabled;
      ch.latch = s.latch ?? 0;
    }
    if (snap.running === void 0) {
      for (let i = 1; i <= 2; i++) {
        if (this.#isSoundFifo(i)) {
          this.#channels[i].wordCount = FIFO_UNITS;
        }
      }
    }
    this.#waiting = snap.waiting ?? 0;
    this.#running = snap.running ?? false;
    this.#current = snap.current ?? -1;
    this.#gamePakAccessed = snap.gamePakAccessed ?? false;
    this.#busValue = snap.busValue ?? 0;
    this.#moving = false;
  }
  /** Reset all DMA channels */
  reset() {
    for (let i = 0; i < 4; i++) {
      const ch = this.#channels[i];
      ch.srcAddr = 0;
      ch.dstAddr = 0;
      ch.srcLatch = 0;
      ch.dstLatch = 0;
      ch.wordCount = 0;
      ch.wordCountLatch = 0;
      ch.dstControl = DmaAddrControl.Increment;
      ch.srcControl = DmaAddrControl.Increment;
      ch.repeat = false;
      ch.wordSize = false;
      ch.startTiming = DmaStartTiming.Immediately;
      ch.gamePakDrq = false;
      ch.irqEnable = false;
      ch.enabled = false;
      ch.latch = 0;
      this.#scheduler.cancel(DMA_EVENT_IDS[i]);
    }
    this.#scheduler.cancel(EventId.DmaResume);
    this.#waiting = 0;
    this.#running = false;
    this.#current = -1;
    this.#gamePakAccessed = false;
    this.#moving = false;
    this.#busValue = 0;
  }
};

// node_modules/@gba-kit/gba-emulator/dist/input.js
var InputController = class {
  /** Raw button state: bit set = pressed (internal representation) */
  #buttons = 0;
  /** KEYCNT register value */
  #keycnt = 0;
  #interrupts;
  constructor(interrupts) {
    this.#interrupts = interrupts;
  }
  /** Press a button */
  press(button) {
    this.#buttons |= 1 << button;
    this.#checkKeypadIrq();
  }
  /** Release a button */
  release(button) {
    this.#buttons &= ~(1 << button);
  }
  /** Set all buttons at once (bitmask, bit set = pressed) */
  setButtons(mask) {
    this.#buttons = mask & 1023;
    this.#checkKeypadIrq();
  }
  /** Read KEYINPUT register (active-low: 0 = pressed, 1 = released) */
  readKeyInput() {
    return ~this.#buttons & 1023;
  }
  /** Read KEYCNT register */
  readKeyCnt() {
    return this.#keycnt;
  }
  /** Write KEYCNT register */
  writeKeyCnt(value) {
    this.#keycnt = value & 50175;
    this.#checkKeypadIrq();
  }
  /** Check if keypad IRQ condition is met */
  #checkKeypadIrq() {
    const irqEnable = (this.#keycnt & 1 << 14) !== 0;
    if (!irqEnable) {
      return;
    }
    const selectedButtons = this.#keycnt & 1023;
    const logicalAnd = (this.#keycnt & 1 << 15) !== 0;
    const pressed = this.#buttons & selectedButtons;
    if (logicalAnd) {
      if (pressed === selectedButtons && selectedButtons !== 0) {
        this.#interrupts.requestInterrupt(IrqFlag.Keypad);
      }
    } else {
      if (pressed !== 0) {
        this.#interrupts.requestInterrupt(IrqFlag.Keypad);
      }
    }
  }
  /** Serialize to a plain snapshot. */
  serialize() {
    return { buttons: this.#buttons, keycnt: this.#keycnt };
  }
  /**
   * Restore from a snapshot, held buttons included: a replay that resumes from a
   * snapshot must see the same KEYINPUT the original run saw. (A save-state UI that
   * wants the keys released calls `setButtons(0)` afterwards.)
   */
  deserialize(snap) {
    this.#buttons = snap.buttons & 1023;
    this.#keycnt = snap.keycnt;
  }
  /** Reset */
  reset() {
    this.#buttons = 0;
    this.#keycnt = 0;
  }
};

// node_modules/@gba-kit/gba-emulator/dist/interrupts.js
var IRQ_DELAY = 7;
var ALL_IRQS = 16383;
var STOP_WAKE_IRQS = IrqFlag.Keypad | IrqFlag.GamePak | IrqFlag.Serial;
var imeLineReached = () => {
};
var InterruptController = class {
  /** Master Interrupt Enable (0x04000208) — only bit 0 matters */
  ime = 0;
  /** Interrupt Enable (0x04000200) — which interrupts are enabled */
  ie = 0;
  /** Interrupt Flags (0x04000202) — which interrupts are pending */
  if_ = 0;
  /** Whether the CPU sleeps in Halt or Stop mode, waiting for an interrupt request. */
  halted = false;
  /** The requests that end the current sleep: all of them for Halt, a few for Stop. */
  #wakeIrqs = ALL_IRQS;
  /** Observer for every interrupt request (an event log's IRQ rows). */
  onRequest = null;
  #scheduler;
  constructor(scheduler) {
    this.#scheduler = scheduler;
  }
  /**
   * Request an interrupt by setting bits in IF. `at` is the cycle the hardware raised it, which an
   * event serviced late passes so the CPU still sees the request IRQ_DELAY cycles after it.
   */
  requestInterrupt(flag, at = this.#scheduler.currentCycle) {
    const wasSignalled = (this.ie & this.if_) !== 0;
    this.if_ |= flag;
    this.onRequest?.(flag);
    if (!wasSignalled) {
      this.#signal(at);
    } else if (!this.#scheduler.isScheduled(EventId.Irq)) {
      this.#onSignal();
    }
  }
  /**
   * When IE AND IF is non-zero as of the cycle `at`, the CPU sees it IRQ_DELAY cycles later. A
   * signal already on its way keeps its cycle.
   */
  #signal(at) {
    if ((this.ie & this.if_) !== 0 && !this.#scheduler.isScheduled(EventId.Irq)) {
      this.#scheduler.scheduleAt(EventId.Irq, at + IRQ_DELAY, () => this.#onSignal());
    }
  }
  /** The request reached the CPU, which wakes if the request is one its sleep waits for. */
  #onSignal() {
    if ((this.ie & this.if_ & this.#wakeIrqs) !== 0) {
      this.halted = false;
    }
  }
  /** Whether the CPU sees an enabled request now: IE AND IF is non-zero and its delay has passed. */
  #signalled() {
    return (this.ie & this.if_) !== 0 && !this.#scheduler.isScheduled(EventId.Irq);
  }
  /** HALTCNT with bit 7 clear: Halt, until the CPU sees an enabled request. */
  halt() {
    this.#sleep(ALL_IRQS);
  }
  /**
   * HALTCNT with bit 7 set: Stop, until the CPU sees an enabled keypad, Game Pak or serial
   * request. The emulator keeps the LCD, sound and timers clocked here, where the hardware pauses
   * most of them (GBATEK "System Control"), so frames still complete while the CPU sleeps.
   */
  stop() {
    this.#sleep(STOP_WAKE_IRQS);
  }
  /** Whether the current sleep is Stop rather than Halt. */
  get stopped() {
    return this.halted && this.#wakeIrqs !== ALL_IRQS;
  }
  #sleep(wakeIrqs) {
    this.#wakeIrqs = wakeIrqs;
    this.halted = !(this.#signalled() && (this.ie & this.if_ & wakeIrqs) !== 0);
  }
  /** Acknowledge (clear) interrupt flags by writing to IF. Writing 1 clears. */
  acknowledge(value) {
    this.if_ &= ~value;
  }
  /**
   * Whether the IRQ line is up, an IRQ exception unless CPSR.I masks it: the CPU sees an enabled
   * request, and IME is set and has reached the line.
   */
  irqPending() {
    return this.ime !== 0 && this.#signalled() && !this.#scheduler.isScheduled(EventId.ImeLine);
  }
  /** Read IE register (16-bit). */
  readIe() {
    return this.ie & 16383;
  }
  /** Write IE register (16-bit). Enabling a pending request signals the CPU like a new request. */
  writeIe(value) {
    const wasSignalled = (this.ie & this.if_) !== 0;
    this.ie = value & 16383;
    if (!wasSignalled) {
      this.#signal(this.#scheduler.currentCycle);
    }
  }
  /** Read IF register (16-bit). */
  readIf() {
    return this.if_ & 16383;
  }
  /** Write IF register — writing 1 acknowledges (clears) the flag. */
  writeIf(value) {
    this.acknowledge(value & 16383);
  }
  /** Read IME register. */
  readIme() {
    return this.ime & 1;
  }
  /**
   * Write IME register. Setting it while the CPU already sees a request raises the IRQ line
   * IRQ_DELAY cycles later, as enabling the request in IE would (mGBA io.c: an IME write calls
   * GBATestIRQ); a request still on its way keeps its own cycle. Clearing it lowers the line at once.
   */
  writeIme(value) {
    const enabling = this.ime === 0 && (value & 1) !== 0;
    this.ime = value & 1;
    if (enabling && this.#signalled()) {
      this.#scheduler.schedule(EventId.ImeLine, IRQ_DELAY, imeLineReached);
    } else if (this.ime === 0) {
      this.#scheduler.cancel(EventId.ImeLine);
    }
  }
  /** Serialize to a plain snapshot. */
  serialize() {
    return {
      ime: this.ime,
      ie: this.ie,
      if_: this.if_,
      halted: this.halted,
      stopped: this.stopped
    };
  }
  /** Restore from a snapshot. */
  deserialize(snap) {
    this.ime = snap.ime;
    this.ie = snap.ie;
    this.if_ = snap.if_;
    this.halted = snap.halted;
    this.#wakeIrqs = snap.stopped ? STOP_WAKE_IRQS : ALL_IRQS;
  }
  /**
   * After a snapshot restore: a signal on its way to the CPU, and IME on its way to the IRQ line,
   * keep their cycles and get their callbacks back.
   */
  reattachEvents() {
    if (this.#scheduler.isScheduled(EventId.Irq)) {
      this.#scheduler.reattach(EventId.Irq, () => this.#onSignal());
    }
    if (this.#scheduler.isScheduled(EventId.ImeLine)) {
      this.#scheduler.reattach(EventId.ImeLine, imeLineReached);
    }
  }
  /** Reset all state. */
  reset() {
    this.ime = 0;
    this.ie = 0;
    this.if_ = 0;
    this.halted = false;
    this.#wakeIrqs = ALL_IRQS;
    this.#scheduler.cancel(EventId.Irq);
    this.#scheduler.cancel(EventId.ImeLine);
  }
};

// node_modules/@gba-kit/gba-emulator/dist/ppu/backgrounds.js
var OPAQUE = 65536;
var BG_VRAM_SIZE = 65536;
function read16(arr, offset) {
  return arr[offset] | arr[offset + 1] << 8;
}
function color15to32(color15) {
  const r = (color15 & 31) << 3;
  const g = (color15 >> 5 & 31) << 3;
  const b = (color15 >> 10 & 31) << 3;
  return (4278190080 | b << 16 | g << 8 | r) >>> 0;
}
function parseBgControl(cnt) {
  return {
    priority: cnt & 3,
    tileBase: (cnt >> 2 & 3) * 16384,
    mosaic: !!(cnt & 1 << 6),
    colorMode: cnt >> 7 & 1,
    mapBase: (cnt >> 8 & 31) * 2048,
    overflow: !!(cnt & 1 << 13),
    screenSize: cnt >> 14 & 3
  };
}
function renderTextBgScanline(line, bgIndex, ctrl, bus, lineBuffer) {
  const mmio = bus.mmioRegisters;
  const vram = bus.vram;
  const palette = bus.palette;
  const hofs = read16(mmio, 16 + bgIndex * 4) & 511;
  const vofs = read16(mmio, 18 + bgIndex * 4) & 511;
  const wide = ctrl.screenSize & 1;
  const tall = ctrl.screenSize >> 1;
  const widthMask = (256 << wide) - 1;
  const heightMask = (256 << tall) - 1;
  const y = line + vofs & heightMask;
  const tileRow = y >> 3;
  const fineY = y & 7;
  const rowBase = ctrl.mapBase + (tileRow >> 5) * (wide ? 4096 : 2048) + (tileRow & 31) * 64;
  for (let px = 0; px < SCREEN_WIDTH; px++) {
    const x = px + hofs & widthMask;
    const tileCol = x >> 3;
    const mapEntry = read16(vram, rowBase + (tileCol >> 5) * 2048 + (tileCol & 31) * 2);
    const tileIndex = mapEntry & 1023;
    const pixX = mapEntry & 1 << 10 ? 7 - (x & 7) : x & 7;
    const pixY = mapEntry & 1 << 11 ? 7 - fineY : fineY;
    let paletteIndex = 0;
    if (ctrl.colorMode === 1) {
      const address = ctrl.tileBase + tileIndex * 64 + pixY * 8 + pixX;
      if (address < BG_VRAM_SIZE) {
        paletteIndex = vram[address];
      }
    } else {
      const address = ctrl.tileBase + tileIndex * 32 + pixY * 4 + (pixX >> 1);
      if (address < BG_VRAM_SIZE) {
        const byte = vram[address];
        const colorIndex = pixX & 1 ? byte >> 4 : byte & 15;
        paletteIndex = colorIndex === 0 ? 0 : mapEntry >> 12 << 4 | colorIndex;
      }
    }
    lineBuffer[px] = paletteIndex === 0 ? 0 : OPAQUE | read16(palette, paletteIndex * 2);
  }
}
function renderAffineBgScanline(ctrl, refX, refY, pa, pc, bus, lineBuffer) {
  const vram = bus.vram;
  const palette = bus.palette;
  const logSize = ctrl.screenSize;
  const sizePixels = 128 << logSize;
  const mask = sizePixels - 1;
  let texX = refX;
  let texY = refY;
  for (let px = 0; px < SCREEN_WIDTH; px++) {
    let ix = texX >> 8;
    let iy = texY >> 8;
    texX += pa;
    texY += pc;
    if (ctrl.overflow) {
      ix &= mask;
      iy &= mask;
    } else if ((ix | iy) & -sizePixels) {
      lineBuffer[px] = 0;
      continue;
    }
    const tileIndex = vram[ctrl.mapBase + (iy >> 3 << 4 + logSize) + (ix >> 3) & 65535];
    const colorIndex = vram[ctrl.tileBase + tileIndex * 64 + (iy & 7) * 8 + (ix & 7)];
    lineBuffer[px] = colorIndex === 0 ? 0 : OPAQUE | read16(palette, colorIndex * 2);
  }
}
function renderBitmapBgScanline(mode, frameBase, refX, refY, pa, pc, bus, lineBuffer) {
  const vram = bus.vram;
  const palette = bus.palette;
  const width = mode === 5 ? 160 : SCREEN_WIDTH;
  const height = mode === 5 ? 128 : 160;
  let texX = refX;
  let texY = refY;
  for (let px = 0; px < SCREEN_WIDTH; px++) {
    const ix = texX >> 8;
    const iy = texY >> 8;
    texX += pa;
    texY += pc;
    if (ix < 0 || ix >= width || iy < 0 || iy >= height) {
      lineBuffer[px] = 0;
      continue;
    }
    if (mode === 4) {
      const index = vram[frameBase + iy * SCREEN_WIDTH + ix];
      lineBuffer[px] = index === 0 ? 0 : OPAQUE | read16(palette, index * 2);
    } else {
      lineBuffer[px] = OPAQUE | read16(vram, frameBase + (iy * width + ix) * 2);
    }
  }
}
function readSigned28_8(mmio, offset) {
  const lo = read16(mmio, offset);
  const hi = read16(mmio, offset + 2);
  const raw = lo | hi << 16;
  return raw << 4 >> 4;
}

// node_modules/@gba-kit/gba-emulator/dist/ppu/sprites.js
var OBJ_COLOR_MASK = 255;
var OBJ_PRIORITY_SHIFT = 8;
var OBJ_SEMI_TRANSPARENT = 1 << 10;
var OBJ_MOSAIC = 1 << 11;
var OBJ_WINDOW = 1 << 12;
var OBJ_CYCLES = 1210;
var OBJ_CYCLES_HBLANK_FREE = 954;
var ObjMode;
(function(ObjMode2) {
  ObjMode2[ObjMode2["Normal"] = 0] = "Normal";
  ObjMode2[ObjMode2["SemiTransparent"] = 1] = "SemiTransparent";
  ObjMode2[ObjMode2["Window"] = 2] = "Window";
})(ObjMode || (ObjMode = {}));
var OBJ_WIDTH = [8, 16, 32, 64, 16, 32, 32, 64, 8, 8, 16, 32];
var OBJ_HEIGHT = [8, 16, 32, 64, 8, 8, 16, 32, 16, 32, 32, 64];
function renderSpriteScanline(line, oam, vram, params, out) {
  out.fill(0);
  const { dispcnt, mosaicY } = params;
  const mapping1D = !!(dispcnt & 1 << 6);
  const vramBoundary = (dispcnt & 7) >= 3 ? 81920 : 65536;
  const budget = dispcnt & 1 << 5 ? OBJ_CYCLES_HBLANK_FREE : OBJ_CYCLES;
  let spent = 0;
  for (let i = 0; i < 128; i++) {
    const base = i * 8;
    const attr0 = read16(oam, base);
    const affine = !!(attr0 & 1 << 8);
    if (!affine && attr0 & 1 << 9) {
      continue;
    }
    const mode = attr0 >> 10 & 3;
    const shape = attr0 >> 14;
    if (shape === 3) {
      continue;
    }
    if (budget - 2 * i - spent <= 0) {
      break;
    }
    const attr1 = read16(oam, base + 2);
    const sizeIndex = shape * 4 + (attr1 >> 14);
    const width = OBJ_WIDTH[sizeIndex];
    const height = OBJ_HEIGHT[sizeIndex];
    const doubleSize = affine && !!(attr0 & 1 << 9);
    const boundW = doubleSize ? width * 2 : width;
    const boundH = doubleSize ? height * 2 : height;
    let y = attr0 & 255;
    if (y + boundH > 256) {
      y -= 256;
    }
    if (line < y || line >= y + boundH) {
      continue;
    }
    let x = attr1 & 511;
    if (x >= 256) {
      x -= 512;
    }
    if (x >= SCREEN_WIDTH || x + boundW <= 0) {
      continue;
    }
    spent += affine ? 8 + 2 * boundW + (x < 0 ? x : 0) : width - 2 + (x < 0 ? x >> 1 : 0);
    const isWindow = mode === ObjMode.Window;
    const mosaic = !!(attr0 & 1 << 12) && !isWindow;
    let localY = line - y;
    if (mosaic) {
      localY = Math.max(0, localY - mosaicY);
    }
    const attr2 = read16(oam, base + 4);
    const is256 = !!(attr0 & 1 << 13);
    const baseTile = attr2 & 1023;
    const priority = attr2 >> 10 & 3;
    const paletteBank = attr2 >> 12 << 4;
    const attributes = priority << OBJ_PRIORITY_SHIFT | (mode === ObjMode.SemiTransparent ? OBJ_SEMI_TRANSPARENT : 0) | (mosaic ? OBJ_MOSAIC : 0);
    let pa = 0;
    let pc = 0;
    let texX0 = 0;
    let texY0 = localY;
    if (affine) {
      const paramBase = (attr1 >> 9 & 31) * 32;
      pa = read16(oam, paramBase + 6) << 16 >> 16;
      const pb = read16(oam, paramBase + 14) << 16 >> 16;
      pc = read16(oam, paramBase + 22) << 16 >> 16;
      const pd = read16(oam, paramBase + 30) << 16 >> 16;
      const dy = localY - (boundH >> 1);
      texX0 = pa * -(boundW >> 1) + pb * dy + (width << 7);
      texY0 = pc * -(boundW >> 1) + pd * dy + (height << 7);
    } else if (attr1 & 1 << 13) {
      texY0 = height - 1 - localY;
    }
    const hflip = !affine && !!(attr1 & 1 << 12);
    for (let bx = 0; bx < boundW; bx++) {
      const screenX = x + bx;
      if (screenX < 0) {
        continue;
      }
      if (screenX >= SCREEN_WIDTH) {
        break;
      }
      let texX;
      let texY;
      if (affine) {
        texX = texX0 + pa * bx >> 8;
        texY = texY0 + pc * bx >> 8;
        if (texX < 0 || texX >= width || texY < 0 || texY >= height) {
          continue;
        }
      } else {
        texX = hflip ? width - 1 - bx : bx;
        texY = texY0;
      }
      const blockX = texX >> 3;
      const blockY = texY >> 3;
      let address;
      let colorIndex;
      if (is256) {
        const tile = mapping1D ? baseTile + blockY * (width >> 2) + (blockX << 1) & 1023 : baseTile + (blockY << 5) & 992 | (baseTile & ~1) + (blockX << 1) & 31;
        address = 65536 | tile * 32 + (texY & 7) * 8 + (texX & 7) & 32767;
        colorIndex = address < vramBoundary ? 0 : vram[address];
      } else {
        const tile = mapping1D ? baseTile + blockY * (width >> 3) + blockX & 1023 : baseTile + (blockY << 5) & 992 | baseTile + blockX & 31;
        address = 65536 | tile * 32 + (texY & 7) * 4 + ((texX & 7) >> 1) & 32767;
        const byte = address < vramBoundary ? 0 : vram[address];
        const nibble = texX & 1 ? byte >> 4 : byte & 15;
        colorIndex = nibble === 0 ? 0 : paletteBank | nibble;
      }
      const pixel = out[screenX];
      if (isWindow && colorIndex !== 0) {
        out[screenX] = pixel | OBJ_WINDOW;
      } else if (priority < (pixel >> OBJ_PRIORITY_SHIFT & 3) || (pixel & OBJ_COLOR_MASK) === 0) {
        out[screenX] = colorIndex !== 0 ? pixel & OBJ_WINDOW | attributes | colorIndex : pixel & (OBJ_WINDOW | OBJ_SEMI_TRANSPARENT | OBJ_COLOR_MASK) | attributes & ~OBJ_SEMI_TRANSPARENT;
      }
    }
  }
}

// node_modules/@gba-kit/gba-emulator/dist/ppu/compositor.js
var GREEN_32 = 65280;
var BlendMode;
(function(BlendMode2) {
  BlendMode2[BlendMode2["None"] = 0] = "None";
  BlendMode2[BlendMode2["Alpha"] = 1] = "Alpha";
  BlendMode2[BlendMode2["BrightnessIncrease"] = 2] = "BrightnessIncrease";
  BlendMode2[BlendMode2["BrightnessDecrease"] = 3] = "BrightnessDecrease";
})(BlendMode || (BlendMode = {}));
var LAYER_OBJ = 4;
var LAYER_BD = 5;
var WIN_OBJ = 1 << 4;
var WIN_SFX = 1 << 5;
var WIN_ALL = 63;
function buildWindowMask(windows, obj, mmio, out) {
  const win0Control = mmio[72] & 63;
  const win1Control = mmio[73] & 63;
  const outsideControl = mmio[74] & 63;
  const objWinControl = mmio[75] & 63;
  const { win0, win1, objWin, inside } = windows;
  for (let x = 0; x < SCREEN_WIDTH; x++) {
    const flags = inside[x];
    if (win0 && flags & 1) {
      out[x] = win0Control;
    } else if (win1 && flags & 2) {
      out[x] = win1Control;
    } else if (objWin && obj[x] & OBJ_WINDOW) {
      out[x] = objWinControl;
    } else {
      out[x] = outsideControl;
    }
  }
}
function applyObjMosaic(obj, mosaicWidth, out) {
  let latch = 0;
  let counter = 0;
  for (let x = 0; x < SCREEN_WIDTH; x++) {
    const pixel = obj[x];
    if (counter === 0 || !(pixel & OBJ_MOSAIC) || !(latch & OBJ_MOSAIC) || (pixel >> OBJ_PRIORITY_SHIFT & 3) < (latch >> OBJ_PRIORITY_SHIFT & 3)) {
      latch = pixel;
    }
    out[x] = latch & ~OBJ_WINDOW | pixel & OBJ_WINDOW;
    if (++counter === mosaicWidth) {
      counter = 0;
    }
  }
}
function green6(color) {
  return color >> 4 & 62 | color >> 15 & 1;
}
function blendAlpha(top, bot, eva, evb) {
  const r = Math.min(31, (top & 31) * eva + (bot & 31) * evb + 8 >> 4);
  const g = Math.min(63, green6(top) * eva + green6(bot) * evb + 8 >> 4) >> 1;
  const b = Math.min(31, (top >> 10 & 31) * eva + (bot >> 10 & 31) * evb + 8 >> 4);
  return b << 10 | g << 5 | r;
}
function brightnessIncrease(color, evy) {
  const r = color & 31;
  const g = green6(color);
  const b = color >> 10 & 31;
  return b + ((31 - b) * evy + 8 >> 4) << 10 | g + ((63 - g) * evy + 8 >> 4) >> 1 << 5 | r + ((31 - r) * evy + 8 >> 4);
}
function brightnessDecrease(color, evy) {
  const r = color & 31;
  const g = green6(color);
  const b = color >> 10 & 31;
  return b - (b * evy + 7 >> 4) << 10 | g - (g * evy + 7 >> 4) >> 1 << 5 | r - (r * evy + 7 >> 4);
}
function compositeScanline(layers, obj, windowMask, mmio, palette, framebuffer, offset) {
  const bldcnt = read16(mmio, 80);
  const blendMode = bldcnt >> 6 & 3;
  const firstTargets = bldcnt & 63;
  const secondTargets = bldcnt >> 8 & 63;
  const bldalpha = read16(mmio, 82);
  const eva = Math.min(16, bldalpha & 31);
  const evb = Math.min(16, bldalpha >> 8 & 31);
  const evy = Math.min(16, read16(mmio, 84) & 31);
  const backdrop = read16(palette, 0);
  const layerCount = layers.length;
  for (let x = 0; x < SCREEN_WIDTH; x++) {
    const control = windowMask ? windowMask[x] : WIN_ALL;
    let topLayer = LAYER_BD;
    let topColor = backdrop;
    let topPriority = 3;
    let botLayer = LAYER_BD;
    let botColor = backdrop;
    let botPriority = 3;
    let found = 0;
    for (let i = 0; i < layerCount && found < 2; i++) {
      const bg = layers[i];
      if (!(control & 1 << bg.id)) {
        continue;
      }
      const pixel = bg.lineBuffer[x];
      if (pixel === 0) {
        continue;
      }
      if (found === 0) {
        topLayer = bg.id;
        topColor = pixel & 65535;
        topPriority = bg.priority;
      } else {
        botLayer = bg.id;
        botColor = pixel & 65535;
        botPriority = bg.priority;
      }
      found++;
    }
    let semiTransparent = false;
    if (obj && control & WIN_OBJ) {
      const pixel = obj[x];
      const index = pixel & OBJ_COLOR_MASK;
      if (index !== 0) {
        const priority = pixel >> OBJ_PRIORITY_SHIFT & 3;
        const color2 = read16(palette, 512 + index * 2);
        if (priority <= topPriority) {
          botLayer = topLayer;
          botColor = topColor;
          topLayer = LAYER_OBJ;
          topColor = color2;
          semiTransparent = !!(pixel & OBJ_SEMI_TRANSPARENT);
        } else if (priority <= botPriority) {
          botLayer = LAYER_OBJ;
          botColor = color2;
        }
      }
    }
    let color = topColor;
    if (semiTransparent && secondTargets & 1 << botLayer) {
      color = blendAlpha(topColor, botColor, eva, evb);
    } else if (control & WIN_SFX && firstTargets & 1 << topLayer) {
      if (blendMode === BlendMode.Alpha) {
        if (secondTargets & 1 << botLayer) {
          color = blendAlpha(topColor, botColor, eva, evb);
        }
      } else if (blendMode === BlendMode.BrightnessIncrease) {
        color = brightnessIncrease(topColor, evy);
      } else if (blendMode === BlendMode.BrightnessDecrease) {
        color = brightnessDecrease(topColor, evy);
      }
    }
    framebuffer[offset + x] = color15to32(color & 32767);
  }
  if (mmio[2] & 1) {
    for (let x = offset; x < offset + SCREEN_WIDTH; x += 2) {
      const left = framebuffer[x];
      const right = framebuffer[x + 1];
      framebuffer[x] = (left & ~GREEN_32 | right & GREEN_32) >>> 0;
      framebuffer[x + 1] = (right & ~GREEN_32 | left & GREEN_32) >>> 0;
    }
  }
}

// node_modules/@gba-kit/gba-emulator/dist/ppu/ppu.js
var DISPCNT_LAYERS = 7936;
var DISPCNT_OBJ = 1 << 12;
var REF_BG2X = 1 << 0;
var REF_BG2Y = 1 << 1;
var REF_BG3X = 1 << 2;
var REF_BG3Y = 1 << 3;
var WIN0_V = 1 << 0;
var WIN1_V = 1 << 1;
var WIN0_H = 1 << 2;
var WIN1_H = 1 << 3;
var MODE_FIRST_BG = [0, 0, 2, 2, 2, 2, 0, 0];
var MODE_LAST_BG = [3, 2, 3, 2, 2, 2, -1, -1];
var Ppu = class {
  #framebuffer = new Uint32Array(SCREEN_WIDTH * SCREEN_HEIGHT);
  // Internal affine reference point accumulators (signed 20.8 fixed point)
  #bg2RefX = 0;
  #bg2RefY = 0;
  #bg3RefX = 0;
  #bg3RefY = 0;
  /** Reference point registers written since the last line was drawn (REF_* bits). */
  #refWritten = 0;
  /**
   * DISPCNT sampled at the last three latches, oldest first. A layer shows when it is
   * enabled both in the oldest sample and in DISPCNT now, so enabling takes effect two lines
   * later when written before the line's latch (DISPCNT_LATCH_CYCLE), three when written after
   * it, and disabling at once (NBA ppu.cc LatchDISPCNT, `dispcnt_latch[0] & dispcnt`).
   */
  #dispcntLatch = [0, 0, 0];
  /** WIN0/WIN1 flip-flops (WIN*_V, WIN*_H bits). */
  #windowFlags = 0;
  /** Mosaic vertical counters: how many lines above the current one the BGs and OBJs fetch. */
  #bgMosaicY = 0;
  #objMosaicY = 0;
  /**
   * The OBJ line on display and the one the OBJ engine prepared for the next line, with the
   * scanline each was built for (-1: none).
   */
  #objFront = new Uint32Array(SCREEN_WIDTH);
  #objBack = new Uint32Array(SCREEN_WIDTH);
  #objFrontLine = -1;
  #objBackLine = -1;
  // Scratch buffers, reused per scanline
  #bgBuffers = [
    new Uint32Array(SCREEN_WIDTH),
    new Uint32Array(SCREEN_WIDTH),
    new Uint32Array(SCREEN_WIDTH),
    new Uint32Array(SCREEN_WIDTH)
  ];
  #objMosaicLine = new Uint32Array(SCREEN_WIDTH);
  #windowMask = new Uint8Array(SCREEN_WIDTH);
  #windowInside = new Uint8Array(SCREEN_WIDTH);
  /** Reference to MMIO registers — set by the GBA coordinator */
  mmioRegisters;
  reset() {
    this.#framebuffer.fill(0);
    this.#bg2RefX = 0;
    this.#bg2RefY = 0;
    this.#bg3RefX = 0;
    this.#bg3RefY = 0;
    this.#refWritten = 0;
    this.#dispcntLatch.fill(0);
    this.#windowFlags = 0;
    this.#bgMosaicY = 0;
    this.#objMosaicY = 0;
    this.#objFront.fill(0);
    this.#objBack.fill(0);
    this.#objFrontLine = -1;
    this.#objBackLine = -1;
  }
  /** Serialize to a plain snapshot. */
  serialize() {
    const objLines = new Uint32Array(SCREEN_WIDTH * 2);
    objLines.set(this.#objFront, 0);
    objLines.set(this.#objBack, SCREEN_WIDTH);
    return {
      framebuffer: new Uint32Array(this.#framebuffer),
      bg2RefX: this.#bg2RefX,
      bg2RefY: this.#bg2RefY,
      bg3RefX: this.#bg3RefX,
      bg3RefY: this.#bg3RefY,
      refWritten: this.#refWritten,
      dispcntLatch: [...this.#dispcntLatch],
      windowFlags: this.#windowFlags,
      bgMosaicY: this.#bgMosaicY,
      objMosaicY: this.#objMosaicY,
      objLines,
      objLineNumbers: [this.#objFrontLine, this.#objBackLine]
    };
  }
  /**
   * Restore from a snapshot. A snapshot without the line-start fields restores DISPCNT's latch
   * as three copies of DISPCNT, the windows and mosaic counters cleared, and no OBJ line prepared
   * (`renderScanline` then builds its own).
   */
  deserialize(snap) {
    this.#framebuffer.set(snap.framebuffer);
    this.#bg2RefX = snap.bg2RefX;
    this.#bg2RefY = snap.bg2RefY;
    this.#bg3RefX = snap.bg3RefX;
    this.#bg3RefY = snap.bg3RefY;
    this.#refWritten = snap.refWritten ?? 0;
    const dispcnt = this.mmioRegisters ? read16(this.mmioRegisters, 0) : 0;
    const latch = snap.dispcntLatch ?? [dispcnt, dispcnt, dispcnt];
    for (let i = 0; i < 3; i++) {
      this.#dispcntLatch[i] = latch[i] ?? dispcnt;
    }
    this.#windowFlags = snap.windowFlags ?? 0;
    this.#bgMosaicY = snap.bgMosaicY ?? 0;
    this.#objMosaicY = snap.objMosaicY ?? 0;
    if (snap.objLines && snap.objLineNumbers) {
      this.#objFront.set(snap.objLines.subarray(0, SCREEN_WIDTH));
      this.#objBack.set(snap.objLines.subarray(SCREEN_WIDTH, SCREEN_WIDTH * 2));
      this.#objFrontLine = snap.objLineNumbers[0] ?? -1;
      this.#objBackLine = snap.objLineNumbers[1] ?? -1;
    } else {
      this.#objFrontLine = -1;
      this.#objBackLine = -1;
    }
  }
  /**
   * A write to BG2X/BG2Y/BG3X/BG3Y copies the register into that axis's internal reference point
   * at once (GBATEK, LCD I/O BG Rotation/Scaling: a write "does immediately copy the new value to
   * the corresponding internal register"). A write before the line is drawn is that line's
   * origin; one in HBlank stays marked, so the next line start reloads it over the end-of-line
   * step and it is the next line's origin (mGBA video-software.c `bg->sx = bg->refx`).
   */
  reloadBgRefPoint(bgIndex, isX) {
    const axis = bgIndex === 2 ? isX ? REF_BG2X : REF_BG2Y : isX ? REF_BG3X : REF_BG3Y;
    if (this.mmioRegisters) {
      this.#reloadAffineRefs(this.mmioRegisters, axis);
    }
    this.#refWritten |= axis;
  }
  getFramebuffer() {
    return this.#framebuffer;
  }
  /**
   * Shift DISPCNT into the three-line latch (see `#dispcntLatch`). It shifts on lines 0-160 and
   * 225-227, so a change made before line 225 is fully latched by line 0 (NanoBoyAdvance ppu.cc
   * LatchDISPCNT).
   */
  latchDispcnt(line, bus) {
    if (line <= VISIBLE_SCANLINES || line >= TOTAL_SCANLINES - 3) {
      this.#dispcntLatch[0] = this.#dispcntLatch[1];
      this.#dispcntLatch[1] = this.#dispcntLatch[2];
      this.#dispcntLatch[2] = read16(bus.mmioRegisters, 0);
    }
  }
  /** Line-start work for `line` (0-227); runs before that line renders. */
  beginScanline(line, bus) {
    const mmio = bus.mmioRegisters;
    const dispcnt = read16(mmio, 0);
    if (line >= 1 && line <= VISIBLE_SCANLINES) {
      this.#finishVisibleLine(line - 1, mmio, dispcnt);
    }
    for (let i = 0; i < 2; i++) {
      const winV = read16(mmio, 68 + i * 2);
      const flag = i === 0 ? WIN0_V : WIN1_V;
      if (line === winV >> 8) {
        this.#windowFlags |= flag;
      }
      if (line === (winV & 255)) {
        this.#windowFlags &= ~flag;
      }
    }
    if (line < VISIBLE_SCANLINES) {
      this.#reloadAffineRefs(mmio, line === 0 ? REF_BG2X | REF_BG2Y | REF_BG3X | REF_BG3Y : this.#refWritten);
    } else {
      this.#sweepWindowsHorizontal(mmio, null);
    }
    if (line < VISIBLE_SCANLINES) {
      const front = this.#objFront;
      this.#objFront = this.#objBack;
      this.#objBack = front;
      this.#objFrontLine = this.#objBackLine;
      this.#objBackLine = -1;
    }
    const next = line === TOTAL_SCANLINES - 1 ? 0 : line + 1;
    if (next < VISIBLE_SCANLINES) {
      this.#renderObjLine(next, bus, this.#objBack);
      this.#objBackLine = next;
      const sizeY = (read16(mmio, 76) >> 12 & 15) + 1;
      this.#objMosaicY = next < VISIBLE_SCANLINES - 1 ? stepMosaicCounter(this.#objMosaicY, sizeY) : 0;
    }
  }
  renderScanline(line, bus) {
    if (line < 0 || line >= SCREEN_HEIGHT) {
      return;
    }
    this.#refWritten = 0;
    const mmio = bus.mmioRegisters;
    const dispcnt = read16(mmio, 0);
    const fbOffset = line * SCREEN_WIDTH;
    this.#sweepWindowsHorizontal(mmio, this.#windowInside);
    if (dispcnt & 1 << 7) {
      this.#framebuffer.fill(4294967295, fbOffset, fbOffset + SCREEN_WIDTH);
      return;
    }
    if (this.#objFrontLine !== line) {
      this.#renderObjLine(line, bus, this.#objFront);
      this.#objFrontLine = line;
    }
    const enabled = this.#dispcntLatch[0] & dispcnt & DISPCNT_LAYERS;
    const mode = dispcnt & 7;
    const layers = [];
    const firstBg = MODE_FIRST_BG[mode];
    const lastBg = MODE_LAST_BG[mode];
    for (let id = firstBg; id <= lastBg; id++) {
      if (enabled & 256 << id) {
        const ctrl = parseBgControl(read16(mmio, 8 + id * 2));
        const buf = this.#bgBuffers[id];
        this.#renderBg(id, mode, ctrl, line, dispcnt, bus, buf);
        layers.push({ id, priority: ctrl.priority, lineBuffer: buf });
      }
    }
    layers.sort((a, b) => a.priority - b.priority || a.id - b.id);
    const objEnabled = !!(enabled & DISPCNT_OBJ);
    let obj = null;
    if (objEnabled) {
      const mosaicWidth = (read16(mmio, 76) >> 8 & 15) + 1;
      if (mosaicWidth > 1) {
        applyObjMosaic(this.#objFront, mosaicWidth, this.#objMosaicLine);
        obj = this.#objMosaicLine;
      } else {
        obj = this.#objFront;
      }
    }
    const windows = {
      win0: !!(dispcnt & 1 << 13),
      win1: !!(dispcnt & 1 << 14),
      objWin: !!(dispcnt & 1 << 15) && objEnabled,
      inside: this.#windowInside
    };
    let windowMask = null;
    if (windows.win0 || windows.win1 || windows.objWin) {
      buildWindowMask(windows, this.#objFront, mmio, this.#windowMask);
      windowMask = this.#windowMask;
    }
    compositeScanline(layers, obj, windowMask, mmio, bus.palette, this.#framebuffer, fbOffset);
  }
  // ─── Backgrounds ─────────────────────────────────────────────────
  #renderBg(id, mode, ctrl, line, dispcnt, bus, buf) {
    const mmio = bus.mmioRegisters;
    if (mode === 0 || mode === 1 && id < 2) {
      renderTextBgScanline(ctrl.mosaic ? line - this.#bgMosaicY : line, id, ctrl, bus, buf);
    } else {
      const paramBase = id === 2 ? 32 : 48;
      const pa = read16(mmio, paramBase) << 16 >> 16;
      const pc = read16(mmio, paramBase + 4) << 16 >> 16;
      const refX = id === 2 ? this.#bg2RefX : this.#bg3RefX;
      const refY = id === 2 ? this.#bg2RefY : this.#bg3RefY;
      if (mode <= 2) {
        renderAffineBgScanline(ctrl, refX, refY, pa, pc, bus, buf);
      } else {
        const frameBase = mode !== 3 && dispcnt & 1 << 4 ? 40960 : 0;
        renderBitmapBgScanline(mode, frameBase, refX, refY, pa, pc, bus, buf);
      }
    }
    if (ctrl.mosaic) {
      const mosaicWidth = (read16(mmio, 76) & 15) + 1;
      if (mosaicWidth > 1) {
        applyHorizontalMosaic(buf, mosaicWidth);
      }
    }
  }
  // ─── Line-start State ────────────────────────────────────────────
  /**
   * The end of visible line `line`: step the BG mosaic counter, then the affine reference
   * points of the BGs this mode draws through them — by PB/PD per line, or with mosaic by
   * size*PB/PD each time the counter wraps. A BG whose latched enable is off holds its point.
   * NBA background.cc DrawBackgroundImpl (cycle 1232, AdvanceBGXY).
   */
  #finishVisibleLine(line, mmio, dispcnt) {
    const sizeY = (read16(mmio, 76) >> 4 & 15) + 1;
    this.#bgMosaicY = line < VISIBLE_SCANLINES - 1 ? stepMosaicCounter(this.#bgMosaicY, sizeY) : 0;
    const mode = dispcnt & 7;
    const enabled = this.#dispcntLatch[0] & dispcnt;
    if (mode >= 1 && mode <= 5 && enabled & 1 << 10) {
      const step = this.#affineStep(mmio, 12, sizeY);
      if (step) {
        this.#bg2RefX += step * (read16(mmio, 34) << 16 >> 16);
        this.#bg2RefY += step * (read16(mmio, 38) << 16 >> 16);
      }
    }
    if (mode === 2 && enabled & 1 << 11) {
      const step = this.#affineStep(mmio, 14, sizeY);
      if (step) {
        this.#bg3RefX += step * (read16(mmio, 50) << 16 >> 16);
        this.#bg3RefY += step * (read16(mmio, 54) << 16 >> 16);
      }
    }
  }
  /** How many lines of PB/PD an affine BG advances by at the end of this line. */
  #affineStep(mmio, bgcntOffset, mosaicSizeY) {
    if (!(read16(mmio, bgcntOffset) & 1 << 6)) {
      return 1;
    }
    return this.#bgMosaicY === 0 ? mosaicSizeY : 0;
  }
  /** Reload the axes in `which` (REF_* bits) from BGxX/BGxY and clear their written marks. */
  #reloadAffineRefs(mmio, which) {
    if (which & REF_BG2X) {
      this.#bg2RefX = readSigned28_8(mmio, 40);
    }
    if (which & REF_BG2Y) {
      this.#bg2RefY = readSigned28_8(mmio, 44);
    }
    if (which & REF_BG3X) {
      this.#bg3RefX = readSigned28_8(mmio, 56);
    }
    if (which & REF_BG3Y) {
      this.#bg3RefY = readSigned28_8(mmio, 60);
    }
    this.#refWritten &= ~which;
  }
  /**
   * Sweep both windows' horizontal flip-flops over x = 0..255: on at the left edge, off at
   * the right edge, carried over to the next line. Writes each visible pixel's coverage
   * (bit 0 WIN0, bit 1 WIN1, combined with the vertical flip-flops) into `inside` when given.
   * NBA window.cc DrawWindow.
   */
  #sweepWindowsHorizontal(mmio, inside) {
    const win0H = read16(mmio, 64);
    const win1H = read16(mmio, 66);
    const left0 = win0H >> 8;
    const right0 = win0H & 255;
    const left1 = win1H >> 8;
    const right1 = win1H & 255;
    let flags = this.#windowFlags;
    if (inside) {
      const v0 = flags & WIN0_V ? 1 : 0;
      const v1 = flags & WIN1_V ? 2 : 0;
      for (let x = 0; x < SCREEN_WIDTH; x++) {
        if (x === left0) {
          flags |= WIN0_H;
        }
        if (x === right0) {
          flags &= ~WIN0_H;
        }
        if (x === left1) {
          flags |= WIN1_H;
        }
        if (x === right1) {
          flags &= ~WIN1_H;
        }
        inside[x] = (flags & WIN0_H ? v0 : 0) | (flags & WIN1_H ? v1 : 0);
      }
    }
    flags &= ~(WIN0_H | WIN1_H);
    if (left0 > right0) {
      flags |= WIN0_H;
    }
    if (left1 > right1) {
      flags |= WIN1_H;
    }
    this.#windowFlags = flags;
  }
  // ─── OBJ ─────────────────────────────────────────────────────────
  #renderObjLine(line, bus, out) {
    const dispcnt = read16(bus.mmioRegisters, 0);
    if (!(dispcnt & DISPCNT_OBJ)) {
      out.fill(0);
      return;
    }
    renderSpriteScanline(line, bus.oam, bus.vram, { dispcnt, mosaicY: this.#objMosaicY }, out);
  }
};
function stepMosaicCounter(counter, size) {
  const next = counter + 1;
  return next === size ? 0 : next & 15;
}
function applyHorizontalMosaic(buf, mosaicH) {
  for (let x = 0; x < SCREEN_WIDTH; x++) {
    buf[x] = buf[x - x % mosaicH];
  }
}

// node_modules/@gba-kit/gba-emulator/dist/scheduler.js
var Scheduler = class {
  /** Current cycle count (global clock) */
  currentCycle = 0;
  /** Scheduled events indexed by EventId */
  #events;
  /** The earliest `fireCycle` of an active event, Infinity when none is. */
  #nextEventCycle = Infinity;
  constructor() {
    this.#events = new Array(EventId.Count);
    for (let i = 0; i < EventId.Count; i++) {
      this.#events[i] = { fireCycle: 0, callback: () => {
      }, active: false };
    }
  }
  /** The cycle the next event is due at, Infinity when nothing is scheduled. */
  get nextEventCycle() {
    return this.#nextEventCycle;
  }
  /** Schedule an event to fire after `deltaCycles` cycles from now. */
  schedule(id, deltaCycles, callback) {
    this.scheduleAt(id, this.currentCycle + deltaCycles, callback);
  }
  /** Schedule an event to fire at the absolute cycle `fireCycle`. */
  scheduleAt(id, fireCycle, callback) {
    const event = this.#events[id];
    const wasEarliest = event.active && event.fireCycle === this.#nextEventCycle;
    event.fireCycle = fireCycle;
    event.callback = callback;
    event.active = true;
    if (wasEarliest) {
      this.#findNextEvent();
    } else if (fireCycle < this.#nextEventCycle) {
      this.#nextEventCycle = fireCycle;
    }
  }
  /**
   * Replace the callback of an already-scheduled event WITHOUT moving it. This is
   * how a restored snapshot gets its callbacks back: `fireCycle` is state and must
   * survive the round trip exactly, or a restored machine drifts from the original.
   */
  reattach(id, callback) {
    this.#events[id].callback = callback;
  }
  /** Cancel a scheduled event. */
  cancel(id) {
    const event = this.#events[id];
    if (!event.active) {
      return;
    }
    event.active = false;
    if (event.fireCycle === this.#nextEventCycle) {
      this.#findNextEvent();
    }
  }
  /** Check if an event is currently scheduled. */
  isScheduled(id) {
    return this.#events[id].active;
  }
  /** The cycle a scheduled event is due at, Infinity when it is not scheduled. */
  dueCycle(id) {
    const event = this.#events[id];
    return event.active ? event.fireCycle : Infinity;
  }
  /** Get the number of cycles until a specific event fires. Returns 0 if not scheduled. */
  cyclesUntilEvent(id) {
    const event = this.#events[id];
    if (!event.active) {
      return 0;
    }
    return Math.max(0, event.fireCycle - this.currentCycle);
  }
  /**
   * Get the number of cycles until the next event fires.
   * Returns Infinity if no events are scheduled.
   */
  cyclesUntilNextEvent() {
    return Math.max(0, this.#nextEventCycle - this.currentCycle);
  }
  /** Move the clock forward by `cycles`, firing nothing: the CPU, a DMA or the BIOS used the time. */
  advance(cycles) {
    this.currentCycle += cycles;
  }
  /**
   * Fire the earliest event if it is due (ties in EventId order); returns whether one fired. Firing
   * them one at a time lets the run loop stop between two, at a frame's end, when a long instruction
   * or DMA has let several frames' events come due at once.
   */
  runNextDueEvent() {
    if (this.#nextEventCycle > this.currentCycle) {
      return false;
    }
    let next;
    for (let i = 0; i < EventId.Count; i++) {
      const event = this.#events[i];
      if (event.active && event.fireCycle === this.#nextEventCycle) {
        next = event;
        break;
      }
    }
    next.active = false;
    this.#findNextEvent();
    next.callback(next.fireCycle);
    return true;
  }
  /** Fire every event that is due, earliest first, those the callbacks schedule included. */
  runDueEvents() {
    while (this.runNextDueEvent()) {
    }
  }
  /** Advance the clock by `cycles` and fire the events that come due. */
  tick(cycles) {
    this.advance(cycles);
    this.runDueEvents();
  }
  #findNextEvent() {
    let min = Infinity;
    for (let i = 0; i < EventId.Count; i++) {
      const event = this.#events[i];
      if (event.active && event.fireCycle < min) {
        min = event.fireCycle;
      }
    }
    this.#nextEventCycle = min;
  }
  /** Serialize to a plain snapshot (callbacks are NOT saved). */
  serialize() {
    const events = [];
    for (let i = 0; i < EventId.Count; i++) {
      const e = this.#events[i];
      events.push({ fireCycle: e.fireCycle, active: e.active });
    }
    return { currentCycle: this.currentCycle, events };
  }
  /**
   * Restore from a snapshot. Callbacks must be re-registered by the caller. A slot missing from an
   * older snapshot restores as not scheduled.
   */
  deserialize(snap) {
    this.currentCycle = snap.currentCycle;
    for (let i = 0; i < EventId.Count; i++) {
      const e = this.#events[i];
      const s = snap.events[i];
      e.fireCycle = s?.fireCycle ?? 0;
      e.active = s?.active ?? false;
    }
    this.#findNextEvent();
  }
  /** Reset all events and the cycle counter. */
  reset() {
    this.currentCycle = 0;
    for (let i = 0; i < EventId.Count; i++) {
      this.#events[i].active = false;
    }
    this.#nextEventCycle = Infinity;
  }
};

// node_modules/@gba-kit/gba-emulator/dist/serial.js
var SIODATA32_L = 288;
var SIODATA32_H = 290;
var SIOMULTI2 = 292;
var SIOMULTI3 = 294;
var SIOCNT = 296;
var SIODATA8 = 298;
var RCNT = 308;
var JOYCNT = 320;
var JOY_RECV_L = 336;
var JOY_RECV_H = 338;
var JOY_TRANS_L = 340;
var JOY_TRANS_H = 342;
var JOYSTAT = 344;
function isSerialRegister(offset) {
  return offset >= SIODATA32_L && offset <= SIODATA8 || offset === RCNT || offset === JOYCNT || offset >= JOY_RECV_L && offset <= JOYSTAT;
}
var SioMode;
(function(SioMode2) {
  SioMode2[SioMode2["Normal8"] = 0] = "Normal8";
  SioMode2[SioMode2["Normal32"] = 1] = "Normal32";
  SioMode2[SioMode2["Multi"] = 2] = "Multi";
  SioMode2[SioMode2["Uart"] = 3] = "Uart";
  SioMode2[SioMode2["GeneralPurpose"] = 4] = "GeneralPurpose";
  SioMode2[SioMode2["JoyBus"] = 5] = "JoyBus";
})(SioMode || (SioMode = {}));
var SIOCNT_INTERNAL_CLOCK = 1 << 0;
var SIOCNT_2MHZ = 1 << 1;
var SIOCNT_SO_IDLE = 1 << 3;
var SIOCNT_START = 1 << 7;
var SIOCNT_IRQ = 1 << 14;
var SIOCNT_WRITABLE = 32767;
var SIOCNT_NORMAL_READ = 32651;
var SIOCNT_MULTI_READ = 32643;
var SIOCNT_UART_READ = 32655;
var SIOCNT_SI = 1 << 2;
var SIOCNT_MULTI_SD = 1 << 3;
var SIOCNT_UART_RECEIVE_EMPTY = 1 << 5;
var RCNT_WRITABLE = 49663;
var RCNT_GENERAL_PURPOSE = 1 << 15;
var RCNT_JOY_BUS = 1 << 14;
var RCNT_LINE_BITS = 15;
var LINE_SC = 1 << 0;
var LINE_SD = 1 << 1;
var LINE_SI = 1 << 2;
var LINE_SO = 1 << 3;
var JOYCNT_FLAGS = 7;
var JOYCNT_IRQ = 64;
var JOYSTAT_WRITABLE = 48;
var JOYSTAT_READABLE = 58;
var CYCLES_PER_BIT_256K = CPU_FREQ / 262144;
var CYCLES_PER_BIT_2M = CPU_FREQ / 2097152;
var SerialPort = class {
  #io;
  #scheduler;
  #interrupts;
  constructor(io, scheduler, interrupts) {
    this.#io = io;
    this.#scheduler = scheduler;
    this.#interrupts = interrupts;
  }
  /** The serial register at `offset` as the CPU reads it. Reading has no side effects. */
  read16(offset) {
    switch (offset) {
      case SIOCNT:
        return this.#readSiocnt();
      case SIODATA8:
        return this.#mode() === SioMode.Uart ? 0 : this.#load(SIODATA8);
      case RCNT:
        return this.#load(RCNT) & ~RCNT_LINE_BITS | this.#lines();
      case JOYCNT:
        return this.#load(JOYCNT) & (JOYCNT_FLAGS | JOYCNT_IRQ);
      case JOY_TRANS_L:
      case JOY_TRANS_H:
        return 0;
      // the JOY bus host reads the send registers; the CPU reads 0
      case JOYSTAT:
        return this.#load(JOYSTAT) & JOYSTAT_READABLE;
      default:
        return this.#load(offset);
    }
  }
  /** Write the byte lanes `mask` selects of the serial register at `offset`. */
  write16(offset, value, mask) {
    const merged = (this.#load(offset) & ~mask | value & mask) & 65535;
    switch (offset) {
      case SIODATA32_L:
      case SIODATA32_H:
        if (this.#mode() === SioMode.Normal32) {
          this.#store(offset, merged);
        }
        return;
      case SIOMULTI2:
      case SIOMULTI3:
      case JOY_RECV_L:
      case JOY_RECV_H:
        return;
      // receive registers: a transfer fills them
      case SIODATA8:
        if (this.#mode() !== SioMode.Uart) {
          this.#store(offset, merged);
        }
        return;
      case SIOCNT:
        this.#writeSiocnt(merged);
        return;
      case RCNT:
        this.#store(RCNT, merged & RCNT_WRITABLE);
        return;
      case JOYCNT: {
        const acknowledged = value & mask & JOYCNT_FLAGS;
        this.#store(JOYCNT, this.#load(JOYCNT) & JOYCNT_FLAGS & ~acknowledged | merged & JOYCNT_IRQ);
        return;
      }
      case JOYSTAT:
        this.#store(JOYSTAT, this.#load(JOYSTAT) & ~JOYSTAT_WRITABLE | merged & JOYSTAT_WRITABLE);
        return;
      default:
        this.#store(offset, merged);
    }
  }
  /** After a snapshot restore: a transfer in progress keeps its cycle and gets its callback back. */
  reattachEvents() {
    if (this.#scheduler.isScheduled(EventId.Serial)) {
      this.#scheduler.reattach(EventId.Serial, (due) => this.#finishTransfer(due));
    }
  }
  /** Whether a Normal-mode transfer is shifting. */
  get #transferring() {
    return this.#scheduler.isScheduled(EventId.Serial);
  }
  #mode() {
    const rcnt = this.#load(RCNT);
    if (rcnt & RCNT_GENERAL_PURPOSE) {
      return rcnt & RCNT_JOY_BUS ? SioMode.JoyBus : SioMode.GeneralPurpose;
    }
    return this.#load(SIOCNT) >> 12 & 3;
  }
  /**
   * SIOCNT reads by the layout its bits 12-13 select, whatever RCNT says (GBATEK: in General
   * Purpose mode its bits "still exist and are read- and/or write-able in the same manner").
   */
  #readSiocnt() {
    const siocnt = this.#load(SIOCNT);
    switch (siocnt >> 12 & 3) {
      case SioMode.Multi:
        return siocnt & SIOCNT_MULTI_READ | SIOCNT_SI | SIOCNT_MULTI_SD;
      case SioMode.Uart:
        return siocnt & SIOCNT_UART_READ | SIOCNT_UART_RECEIVE_EMPTY;
      default:
        return siocnt & SIOCNT_NORMAL_READ | SIOCNT_SI;
    }
  }
  /**
   * A SIOCNT write. The start bit belongs to a running transfer until it completes (NanoBoyAdvance
   * keeps it set against writes). Setting it in Normal mode with the internal clock starts a
   * transfer of 8 or 32 bits at 256 KHz or 2 MHz (mGBA GBASIOTransferCycles).
   */
  #writeSiocnt(value) {
    const siocnt = value & SIOCNT_WRITABLE;
    if (this.#transferring) {
      this.#store(SIOCNT, siocnt | SIOCNT_START);
      return;
    }
    this.#store(SIOCNT, siocnt);
    const mode = this.#mode();
    if ((mode === SioMode.Normal8 || mode === SioMode.Normal32) && siocnt & SIOCNT_START && siocnt & SIOCNT_INTERNAL_CLOCK) {
      const bits2 = mode === SioMode.Normal32 ? 32 : 8;
      const cycles = bits2 * (siocnt & SIOCNT_2MHZ ? CYCLES_PER_BIT_2M : CYCLES_PER_BIT_256K);
      this.#scheduler.schedule(EventId.Serial, cycles, (due) => this.#finishTransfer(due));
    }
  }
  /**
   * The last bit has shifted at the cycle `due`: the data register holds the bits shifted in from
   * the idle SI line, the start bit clears, and the serial IRQ is requested when enabled.
   */
  #finishTransfer(due) {
    const siocnt = this.#load(SIOCNT) & ~SIOCNT_START;
    this.#store(SIOCNT, siocnt);
    if (siocnt >> 12 & 1) {
      this.#store(SIODATA32_L, 65535);
      this.#store(SIODATA32_H, 65535);
    } else {
      this.#store(SIODATA8, this.#load(SIODATA8) | 255);
    }
    if (siocnt & SIOCNT_IRQ) {
      this.#interrupts.requestInterrupt(IrqFlag.Serial, due);
    }
  }
  /**
   * RCNT bits 0-3: the SC, SD, SI and SO lines (GBATEK: "current SC,SD,SI,SO state"). In General
   * Purpose mode an output pin reads what RCNT drives and an input reads its pull-up, high. In the
   * other modes the port drives them: Normal mode idles SC high and puts SIOCNT bit 3 on SO, with
   * SI pulled high and SD low; Multi-Player and UART idle every line high; JOY bus holds SC and SD
   * low ("SC and SD are set to low") with SI and SO high.
   */
  #lines() {
    const rcnt = this.#load(RCNT);
    switch (this.#mode()) {
      case SioMode.GeneralPurpose: {
        const outputs = rcnt >> 4 & RCNT_LINE_BITS;
        return rcnt & outputs | ~outputs & RCNT_LINE_BITS;
      }
      case SioMode.JoyBus:
        return LINE_SI | LINE_SO;
      case SioMode.Multi:
      case SioMode.Uart:
        return LINE_SC | LINE_SD | LINE_SI | LINE_SO;
      default:
        return LINE_SC | LINE_SI | (this.#load(SIOCNT) & SIOCNT_SO_IDLE ? LINE_SO : 0);
    }
  }
  #load(offset) {
    return this.#io[offset] | this.#io[offset + 1] << 8;
  }
  #store(offset, value) {
    this.#io[offset] = value & 255;
    this.#io[offset + 1] = value >>> 8 & 255;
  }
};

// node_modules/@gba-kit/gba-emulator/dist/flash.js
var FLASH_BANK_BYTES = 65536;
var ERASED_BYTE = 255;
var SECTOR_BYTES = 4096;
var UNLOCK_ADDRESS_1 = 21845;
var UNLOCK_ADDRESS_2 = 10922;
var PANASONIC_MN63F805MNP = { manufacturer: 50, device: 27 };
var SANYO_LE26FV10N1TS = { manufacturer: 98, device: 19 };
var FlashUnlock;
(function(FlashUnlock2) {
  FlashUnlock2[FlashUnlock2["Locked"] = 0] = "Locked";
  FlashUnlock2[FlashUnlock2["First"] = 1] = "First";
  FlashUnlock2[FlashUnlock2["Second"] = 2] = "Second";
})(FlashUnlock || (FlashUnlock = {}));
var FlashCommand;
(function(FlashCommand2) {
  FlashCommand2[FlashCommand2["None"] = 0] = "None";
  FlashCommand2[FlashCommand2["Erase"] = 128] = "Erase";
  FlashCommand2[FlashCommand2["Id"] = 144] = "Id";
  FlashCommand2[FlashCommand2["Program"] = 160] = "Program";
  FlashCommand2[FlashCommand2["SwitchBank"] = 176] = "SwitchBank";
})(FlashCommand || (FlashCommand = {}));
var ERASE_CHIP = 16;
var ERASE_SECTOR = 48;
var LEAVE_ID_MODE = 240;
var GbaFlash = class {
  /** The whole chip, bank 0 first; empty while the cartridge has no flash */
  #data = new Uint8Array(0);
  /** The ID mode answer; the chip's identity, like its size */
  #id = PANASONIC_MN63F805MNP;
  #unlock = FlashUnlock.Locked;
  #command = FlashCommand.None;
  /** Where the bank the window shows starts in #data: 0, or FLASH_BANK_BYTES for bank 1 */
  #bankBase = 0;
  /**
   * Fit the chip the cartridge carries: `banks` 64 KB banks (1 or 2), erased; 0 for a
   * cartridge without flash.
   */
  insert(banks) {
    this.#data = new Uint8Array(banks * FLASH_BANK_BYTES).fill(ERASED_BYTE);
    this.#id = banks > 1 ? SANYO_LE26FV10N1TS : PANASONIC_MN63F805MNP;
    this.#idle();
  }
  /** How many bytes the chip holds: 65536, 131072, or 0 without one. */
  get size() {
    return this.#data.length;
  }
  /** An erased chip in read mode at bank 0, keeping its size and ID. */
  reset() {
    this.#data.fill(ERASED_BYTE);
    this.#idle();
  }
  /** Read mode at bank 0, with no command half sent. */
  #idle() {
    this.#unlock = FlashUnlock.Locked;
    this.#command = FlashCommand.None;
    this.#bankBase = 0;
  }
  serialize() {
    return {
      data: new Uint8Array(this.#data),
      unlock: this.#unlock,
      command: this.#command,
      bank: this.#bankBase / FLASH_BANK_BYTES
    };
  }
  deserialize(snap) {
    this.#data.fill(ERASED_BYTE);
    this.#data.set(snap.data.subarray(0, this.#data.length));
    this.#unlock = snap.unlock;
    this.#command = snap.command;
    const bankBase = snap.bank * FLASH_BANK_BYTES;
    this.#bankBase = bankBase < this.#data.length ? bankBase : 0;
  }
  /** The chip's contents, as a `.sav` file holds them: bank 0, then bank 1. */
  readAll() {
    return new Uint8Array(this.#data);
  }
  /** Put a `.sav` in the chip, erased past its end, in read mode at bank 0. */
  install(bytes) {
    this.#data.fill(ERASED_BYTE);
    this.#data.set(bytes);
    this.#idle();
  }
  /** The byte a CPU read of the window returns at `address`; side-effect free. */
  read8(address) {
    const offset = address & FLASH_BANK_BYTES - 1;
    if (this.#command === FlashCommand.Id && offset < 2) {
      return offset === 0 ? this.#id.manufacturer : this.#id.device;
    }
    return this.#data[this.#bankBase + offset];
  }
  /** Debugger write: store `value` in the bank the window shows, outside the protocol. */
  poke8(address, value) {
    this.#data[this.#bankBase + (address & FLASH_BANK_BYTES - 1)] = value;
  }
  /** A CPU write of the window: one step of the command protocol. */
  write8(address, value) {
    const offset = address & FLASH_BANK_BYTES - 1;
    if (this.#unlock === FlashUnlock.Locked) {
      if (this.#command === FlashCommand.Program) {
        this.#data[this.#bankBase + offset] &= value;
        this.#command = FlashCommand.None;
        return;
      }
      if (this.#command === FlashCommand.SwitchBank) {
        if (offset === 0 && value < 2) {
          this.#bankBase = value * FLASH_BANK_BYTES;
        }
        this.#command = FlashCommand.None;
        return;
      }
      if (offset === UNLOCK_ADDRESS_1 && value === 170) {
        this.#unlock = FlashUnlock.First;
      }
      return;
    }
    if (this.#unlock === FlashUnlock.First) {
      this.#unlock = offset === UNLOCK_ADDRESS_2 && value === 85 ? FlashUnlock.Second : FlashUnlock.Locked;
      return;
    }
    this.#unlock = FlashUnlock.Locked;
    this.#runCommand(offset, value);
  }
  /** The write that follows a complete unlock sequence. */
  #runCommand(offset, value) {
    switch (this.#command) {
      case FlashCommand.Erase:
        if (offset === UNLOCK_ADDRESS_1 && value === ERASE_CHIP) {
          this.#data.fill(ERASED_BYTE);
        } else if (value === ERASE_SECTOR) {
          const start = this.#bankBase + (offset & ~(SECTOR_BYTES - 1));
          this.#data.fill(ERASED_BYTE, start, start + SECTOR_BYTES);
        }
        this.#command = FlashCommand.None;
        return;
      case FlashCommand.Id:
        if (offset === UNLOCK_ADDRESS_1 && value === LEAVE_ID_MODE) {
          this.#command = FlashCommand.None;
        }
        return;
      default:
        break;
    }
    if (offset !== UNLOCK_ADDRESS_1) {
      return;
    }
    switch (value) {
      case FlashCommand.Erase:
      case FlashCommand.Id:
      case FlashCommand.Program:
        this.#command = value;
        break;
      case FlashCommand.SwitchBank:
        if (this.#data.length > FLASH_BANK_BYTES) {
          this.#command = FlashCommand.SwitchBank;
        }
        break;
      default:
        break;
    }
  }
};

// node_modules/@gba-kit/gba-emulator/dist/prefetch.js
var BUFFER_BYTES = 16;
var GamePakPrefetch = class {
  /** WAITCNT bit 14: whether the unit reads ahead. The bus keeps it in step with WAITCNT. */
  enabled = false;
  /** Whether the unit holds or reads opcodes that follow the CPU's last fetch from the cartridge. */
  #active = false;
  /** Address of the oldest opcode in the buffer. */
  #head = 0;
  /** Opcodes in the buffer. */
  #count = 0;
  /** Cycles left of the read in progress, which brings in the opcode after the buffered ones; 0 while idle. */
  #countdown = 0;
  /** Opcode width: 2 in Thumb state, 4 in ARM state. */
  #width = 2;
  /** Cycles one read takes: an S access of `#width` bytes. */
  #duty = 0;
  /**
   * The CPU fetches the opcode at `address` from the cartridge. `price` is what the fetch costs
   * straight from the cartridge, `duty` what one S access costs (the unit's read time). Returns the
   * cycles the fetch takes. `cpuInGamePak` gates the stop penalty (see {@link stop}).
   */
  fetch(address, width, price, duty, cpuInGamePak) {
    if (this.#active) {
      if (this.#count > 0 && address === this.#head) {
        this.#count--;
        this.#head = address + width >>> 0;
        this.#resume();
        this.step(1);
        return 1;
      }
      if (this.#countdown > 0 && address === this.#inFlight()) {
        const wait = this.#countdown;
        this.step(wait);
        this.#head = address + width >>> 0;
        this.#count = 0;
        this.#resume();
        return wait;
      }
    }
    const cycles = this.stop(cpuInGamePak) + price;
    if (this.enabled) {
      this.#active = true;
      this.#head = address + width >>> 0;
      this.#count = 0;
      this.#width = width;
      this.#duty = duty;
      this.#countdown = duty;
    }
    return cycles;
  }
  /**
   * A data access to the cartridge or its save chip, or a fetch the buffer cannot serve: the unit
   * stops and discards its buffer. Returns 1, the extra cycle the access waits, when it comes in the
   * last cycle of a halfword read while the CPU runs from the cartridge; otherwise 0.
   */
  stop(cpuInGamePak) {
    if (!this.#active) {
      return 0;
    }
    this.#active = false;
    const finishing = this.#countdown === 1 || this.#width === 4 && this.#countdown === (this.#duty >> 1) + 1;
    return cpuInGamePak && finishing ? 1 : 0;
  }
  /**
   * `cycles` pass with the cartridge bus free: the read in progress goes on and, while prefetch is
   * enabled, the unit reads on until its buffer is full.
   */
  step(cycles) {
    if (this.#countdown <= 0) {
      return;
    }
    this.#countdown -= cycles;
    while (this.#countdown <= 0) {
      this.#count++;
      if (!this.enabled || this.#count * this.#width >= BUFFER_BYTES) {
        this.#countdown = 0;
        return;
      }
      this.#countdown += this.#duty;
    }
  }
  /** The address the read in progress brings in: the one after the buffered opcodes. */
  #inFlight() {
    return this.#head + this.#count * this.#width >>> 0;
  }
  /** After the CPU takes an opcode, a unit that stopped with a full buffer reads the next one. */
  #resume() {
    if (this.#countdown === 0 && this.enabled) {
      this.#countdown = this.#duty;
    }
  }
  /** Serialize to a plain snapshot. */
  serialize() {
    return {
      active: this.#active,
      head: this.#head,
      count: this.#count,
      countdown: this.#countdown,
      width: this.#width,
      duty: this.#duty
    };
  }
  /** Restore from a snapshot; a snapshot without prefetch state restores the unit stopped and empty. */
  deserialize(snap) {
    if (!snap) {
      this.reset();
      return;
    }
    this.#active = snap.active;
    this.#head = snap.head;
    this.#count = snap.count;
    this.#countdown = snap.countdown;
    this.#width = snap.width;
    this.#duty = snap.duty;
  }
  /** Stopped and empty, as at power-on. */
  reset() {
    this.#active = false;
    this.#head = 0;
    this.#count = 0;
    this.#countdown = 0;
    this.#width = 2;
    this.#duty = 0;
  }
};

// node_modules/@gba-kit/gba-emulator/dist/system-bus.js
var SAVE_TYPE_STRINGS = [
  ["EEPROM_V", "eeprom"],
  ["SRAM_F_V", "sram"],
  ["SRAM_V", "sram"],
  ["FLASH1M_V", "flash1m"],
  ["FLASH512_V", "flash512"],
  ["FLASH_V", "flash512"]
];
var MIN_SAVE_PREFIX = Math.min(...SAVE_TYPE_STRINGS.map(([prefix]) => prefix.length));
var SAVE_VERSION_DIGITS = 3;
var EEPROM_BYTES = 8192;
var LARGE_ROM_BYTES = 16777216;
var LARGE_ROM_EEPROM_OFFSET = 33554176;
var EEPROM_REGION = 13;
var BIOS_SIZE2 = 16384;
var CPSR_THUMB = 1 << 5;
var IO_BASE = 67108864;
var IO_SIZE = 1024;
var MEMORY_CONTROL = 2048;
var MEMORY_CONTROL_RESET = 218103840;
var MEMORY_CONTROL_MASK = 4278190127;
var ROM_N_WAITS = [4, 3, 2, 8];
var ROM_S_WAITS = [
  [2, 1],
  [4, 1],
  [8, 1]
];
var CARTRIDGE_BASE2 = 134217728;
var ROM_REGION = 8;
var SRAM_REGION = 14;
var WAITCNT_PREFETCH = 1 << 14;
function isApuRegister(offset) {
  return offset >= 96 && offset < 160 && offset !== 140 && offset !== 142;
}
var FIFO_A = 160;
var FIFO_B = 164;
var DMA_FIRST = 176;
var DMA_END = 224;
var TIMERS_FIRST = 256;
var TIMERS_END = 272;
var WRITE_ONLY = -1;
var UNUSED = -2;
var IO_READ_MASKS = (() => {
  const table = new Int32Array(IO_SIZE >> 1).fill(UNUSED);
  const set = (offset, mask, halfwords = 1) => {
    table.fill(mask, offset >> 1, (offset >> 1) + halfwords);
  };
  set(0, 65535);
  set(2, 1);
  set(8, 57343, 2);
  set(12, 65535, 2);
  set(16, WRITE_ONLY, 28);
  set(72, 16191, 2);
  set(76, WRITE_ONLY);
  set(80, 16383);
  set(82, 7967);
  set(84, WRITE_ONLY);
  set(FIFO_A, WRITE_ONLY, 4);
  set(310, 0);
  set(322, 0);
  set(346, 0);
  set(518, 0);
  set(522, 0);
  set(770, 0);
  return table;
})();
function merge(current, value, mask) {
  return (current & ~mask | value & mask) >>> 0;
}
var SRAM_BYTES = 32768;
function matchesAt(rom2, at, text) {
  for (let i = 0; i < text.length; i++) {
    if (rom2[at + i] !== text.charCodeAt(i)) {
      return false;
    }
  }
  return true;
}
function digitsAt(rom2, at, count) {
  for (let i = 0; i < count; i++) {
    const byte = rom2[at + i] ?? 0;
    if (byte < 48 || byte > 57) {
      return false;
    }
  }
  return true;
}
function powerOnIoRegisters() {
  const io = new Uint8Array(IO_SIZE);
  for (const register of [MMIO.BG2PA, MMIO.BG2PD, MMIO.BG3PA, MMIO.BG3PD]) {
    io[(register & 1023) + 1] = 1;
  }
  return io;
}
var GbaSystemBus = class {
  /** BIOS ROM (16 KB) — set via loadBios() */
  #bios = new Uint8Array(16384);
  /** External Work RAM (256 KB) */
  ewram = new Uint8Array(262144);
  /** Internal Work RAM (32 KB) */
  iwram = new Uint8Array(32768);
  /** Palette RAM (1 KB) */
  palette = new Uint8Array(1024);
  /** Video RAM (96 KB) */
  vram = new Uint8Array(98304);
  /** Object Attribute Memory (1 KB) */
  oam = new Uint8Array(1024);
  /** Game Pak ROM — set via loadRom() */
  #rom = new Uint8Array(0);
  /** Game Pak SRAM (32 KB), erased */
  sram = new Uint8Array(SRAM_BYTES).fill(ERASED_BYTE);
  /** Game Pak EEPROM */
  #eeprom = new GbaEeprom();
  /** Game Pak flash; holds a chip when the ROM declares one */
  #flash = new GbaFlash();
  /** What the cartridge's ROM declares about its save; cartridge identity, like #rom */
  #save = { type: null, id: null };
  /** WAITCNT register */
  #waitcnt = 0;
  /** POSTFLG register */
  #postflg = 0;
  /**
   * The BIOS read-protection latch: the last BIOS word read while the CPU executed in the BIOS,
   * which is what a BIOS read from anywhere else returns (GBATEK "BIOS Memory"). The real BIOS
   * leaves [0DCh+8] in it at boot.
   */
  #biosLatch = BIOS_LATCH_AFTER_BOOT;
  /** Internal Memory Control (0x04000800) */
  #memoryControl = MEMORY_CONTROL_RESET;
  /**
   * What one access costs in each region (address bits 24-31), wait states included: N and S
   * accesses of 16 bits (8-bit accesses cost the same) and of 32 bits. Rebuilt from WAITCNT and
   * memory control whenever either changes.
   */
  #cyclesN16 = new Uint8Array(256);
  #cyclesS16 = new Uint8Array(256);
  #cyclesN32 = new Uint8Array(256);
  #cyclesS32 = new Uint8Array(256);
  /** The game pak prefetch unit, which reads opcodes ahead of the CPU while WAITCNT bit 14 is set. */
  #prefetch = new GamePakPrefetch();
  // Subsystem references (set during GBA construction)
  #interrupts;
  #timers;
  #dma;
  #input;
  #apu;
  #display;
  #serial;
  /** Until a CPU is connected, the bus sees one held in reset: at PC 0 with an empty pipeline. */
  #cpu = {
    registers: new Uint32Array(16),
    cpsr: 211,
    prefetchedOpcode: 0,
    decodedOpcode: 0,
    flushPipeline: () => {
    }
  };
  /**
   * The I/O register file. Display registers are stored here and the PPU reads them from it; the
   * bytes of a write-only register hold the last value written, which debug views show.
   */
  mmioRegisters = powerOnIoRegisters();
  /** Callback when BG2/BG3 reference point registers are written (for PPU ref point reload) */
  onBgRefPointWrite;
  /** Observer for every write into the I/O register file (an event log's MMIO rows). */
  onMmioWrite = null;
  /** Data watchpoints: fire when a write commits to [start, end). Empty until set. */
  #watchpoints = [];
  /** Read watchpoints: fire when a load returns from [start, end). Empty until set. */
  #readWatchpoints = [];
  /** DMA channel (0-3) currently transferring, or -1 for CPU accesses; attributes hits. */
  #dmaChannel = -1;
  #dmaOrigin = null;
  /** The CPU's registers[15] when a DMA last handed the bus back, -1 before any. */
  #dmaPc = -1;
  /** DMA channel `channel` drives the bus: its accesses are attributed to it (called by the DMA controller). */
  setDmaSource(channel, origin) {
    this.#dmaChannel = channel;
    this.#dmaOrigin = origin;
  }
  /** The DMA hands the bus back to the CPU; #openBus serves its last unit to the next instruction, at registers[15]. */
  clearDmaSource() {
    this.#dmaChannel = -1;
    this.#dmaOrigin = null;
    this.#dmaPc = this.#cpu.registers[15];
  }
  /**
   * Register a write watchpoint over [address, address+length); returns a disposer.
   * `length` is clamped to >= 1.
   */
  addWriteWatchpoint(address, length, onWrite) {
    const len = length >= 1 ? length : 1;
    const wp = { start: address >>> 0, end: address + len >>> 0, onWrite };
    this.#watchpoints.push(wp);
    return () => {
      const i = this.#watchpoints.indexOf(wp);
      if (i >= 0) {
        this.#watchpoints.splice(i, 1);
      }
    };
  }
  /** Remove every registered write watchpoint. */
  clearWriteWatchpoints() {
    this.#watchpoints.length = 0;
  }
  /**
   * Register a read watchpoint over [address, address+length); returns a disposer.
   * Fires after each load through read8/read16/read32, a DMA's included, with the value it
   * returned. Opcode fetches (fetch16/fetch32) and `peek` bypass it.
   */
  addReadWatchpoint(address, length, onRead) {
    const len = length >= 1 ? length : 1;
    const wp = { start: address >>> 0, end: address + len >>> 0, onRead };
    this.#readWatchpoints.push(wp);
    return () => {
      const i = this.#readWatchpoints.indexOf(wp);
      if (i >= 0) {
        this.#readWatchpoints.splice(i, 1);
      }
    };
  }
  /** Remove every registered read watchpoint. */
  clearReadWatchpoints() {
    this.#readWatchpoints.length = 0;
  }
  /** Whether any write watchpoint is registered (hot-path gate). */
  hasWatchpoints() {
    return this.#watchpoints.length > 0;
  }
  /** Whether any read watchpoint is registered (hot-path gate). */
  hasReadWatchpoints() {
    return this.#readWatchpoints.length > 0;
  }
  /** Notify read watchpoints overlapping a load of `size` bytes at `base` that returned `value`. */
  #notifyRead(base, value, size) {
    const lo = base >>> 0;
    const hi = lo + size >>> 0;
    const list = this.#readWatchpoints.length === 1 ? this.#readWatchpoints : this.#readWatchpoints.slice();
    for (const wp of list) {
      if (lo < wp.end && hi > wp.start) {
        const address = (lo > wp.start ? lo : wp.start) >>> 0;
        wp.onRead({ address, value, size, dmaChannel: this.#dmaChannel, dmaOrigin: this.#dmaOrigin });
      }
    }
  }
  /**
   * Notify watchpoints overlapping a committed write of `value` (masked to `size`)
   * at canonical base `base`. Callers gate on `hasWatchpoints()` first.
   */
  #notifyWrite(base, value, size) {
    const wps = this.#watchpoints;
    const lo = base >>> 0;
    const hi = lo + size >>> 0;
    const dmaChannel = this.#dmaChannel;
    const dmaOrigin = this.#dmaOrigin;
    const list = wps.length === 1 ? wps : wps.slice();
    for (const wp of list) {
      if (lo < wp.end && hi > wp.start) {
        const address = (lo > wp.start ? lo : wp.start) >>> 0;
        wp.onWrite({ address, value, size, dmaChannel, dmaOrigin });
      }
    }
  }
  constructor() {
    this.#updateWaitStates();
  }
  /** Wire up subsystem references */
  connect(parts) {
    this.#interrupts = parts.interrupts;
    this.#timers = parts.timers;
    this.#dma = parts.dma;
    this.#input = parts.input;
    this.#apu = parts.apu;
    this.#display = parts.display;
    this.#serial = parts.serial;
    this.#cpu = parts.cpu;
  }
  /**
   * Set the BIOS read-protection latch to the opcode the real BIOS would have fetched last, for
   * BIOS code the HLE runs without fetching it (an SWI: see BIOS_LATCH_AFTER_SWI).
   */
  latchBiosOpcode(opcode) {
    this.#biosLatch = opcode >>> 0;
  }
  /** Load BIOS ROM data */
  loadBios(data) {
    this.#bios = new Uint8Array(16384);
    this.#bios.set(data.subarray(0, 16384));
  }
  /** Write a 32-bit value to the BIOS region (for installing HLE stubs) */
  writeBios32(address, value) {
    const offset = address & 16383;
    this.#bios[offset] = value & 255;
    this.#bios[offset + 1] = value >>> 8 & 255;
    this.#bios[offset + 2] = value >>> 16 & 255;
    this.#bios[offset + 3] = value >>> 24 & 255;
  }
  /** Load Game Pak ROM data */
  loadRom(data) {
    this.#rom = new Uint8Array(data.length);
    this.#rom.set(data);
    this.#detectSaveType(data);
  }
  /**
   * The save type from the SDK string the build embeds, and the chip that goes with it. The
   * string is word-aligned and ends in three version digits; a match with the digits wins over
   * any bare prefix, so a chance run of letters elsewhere in the ROM (compressed data, most of all)
   * cannot outvote the declaration. A ROM whose strings all lack the digits, as homebrew and test
   * ROMs write them (`SRAM_V`), takes the first bare prefix, as NanoBoyAdvance does (loader/rom.cc
   * GetBackupType).
   */
  #detectSaveType(rom2) {
    this.#save = this.#findSaveDeclaration(rom2);
    const type = this.#save.type;
    this.#flash.insert(type === "flash1m" ? 2 : type === "flash512" ? 1 : 0);
  }
  #findSaveDeclaration(rom2) {
    let barePrefix = null;
    for (let i = 0; i + MIN_SAVE_PREFIX <= rom2.length; i += 4) {
      for (const [prefix, type] of SAVE_TYPE_STRINGS) {
        if (!matchesAt(rom2, i, prefix)) {
          continue;
        }
        const end = i + prefix.length;
        if (digitsAt(rom2, end, SAVE_VERSION_DIGITS)) {
          return { type, id: String.fromCharCode(...rom2.subarray(i, end + SAVE_VERSION_DIGITS)) };
        }
        barePrefix ??= { type, id: prefix };
      }
    }
    return barePrefix ?? { type: null, id: null };
  }
  /** What the cartridge's ROM declares about its battery-backed save. */
  get save() {
    return this.#save;
  }
  /**
   * How many bytes the cartridge's EEPROM holds — 512 for 4 Kbit, 8192 for 64 Kbit — once a
   * transfer settles it, the length of an installed `.sav` before that, and 0 while neither has.
   */
  get eepromSaveBytes() {
    return this.#eeprom.saveBytes;
  }
  /**
   * The cartridge's battery-backed memory, whole, in the byte order a `.sav` file uses: the
   * EEPROM, the SRAM, or the flash chip with bank 0 first. A side-effect-free copy (a bus read
   * clocks the EEPROM protocol and returns a flash chip's ID in ID mode). Null when the ROM
   * declares no save.
   */
  readBackup() {
    switch (this.#save.type) {
      case null:
        return null;
      case "eeprom":
        return this.#eeprom.read8();
      case "sram":
        return new Uint8Array(this.sram);
      case "flash512":
      case "flash1m":
        return this.#flash.readAll();
    }
  }
  /**
   * Install a `.sav` as the cartridge's battery-backed memory, erased (0xFF) past the end of
   * `bytes`. The caller decides which file sizes fit the declared chip (debug-core
   * cartridge-save.ts); this throws only when the ROM declares no save or `bytes` exceeds the chip.
   */
  writeBackup(bytes) {
    if (this.#save.type === null) {
      throw new Error("this ROM declares no save type");
    }
    const type = this.#save.type;
    const target = type === "eeprom" ? EEPROM_BYTES : type === "sram" ? this.sram.length : this.#flash.size;
    if (bytes.length > target) {
      throw new Error(`${bytes.length} bytes do not fit in ${target}`);
    }
    switch (type) {
      case "eeprom":
        this.#eeprom.install(bytes);
        return;
      case "sram":
        this.sram.fill(ERASED_BYTE);
        this.sram.set(bytes);
        return;
      case "flash512":
      case "flash1m":
        this.#flash.install(bytes);
    }
  }
  // ─── Memory Map Classification ────────────────────────────────────
  /**
   * Debugger read: `length` bytes starting at `address`, taken from the backing arrays without
   * the bus's side effects (no EEPROM clocking, no read watchpoints). `readable` counts the
   * leading bytes that map to something; the rest of `data` is zero and is not memory contents.
   * Mirrors resolve to their canonical bytes, and the BIOS reads whole wherever the CPU runs.
   * MMIO reads as the CPU sees it, except that a write-only register shows the value last
   * written to it and an unused one shows 0, where the CPU reads open bus.
   */
  peek(address, length) {
    const data = new Uint8Array(length);
    let readable = 0;
    for (let i = 0; i < length; i++) {
      const value = this.#peekByte(address + i >>> 0);
      if (value === null) {
        break;
      }
      data[i] = value;
      readable++;
    }
    return { data, readable };
  }
  #peekByte(addr) {
    const offset = addr & 16777215;
    switch (addr >>> 24 & 255) {
      case 0:
        return offset < BIOS_SIZE2 ? this.#bios[offset] : null;
      case 2:
        return this.ewram[addr & 262143];
      case 3:
        return this.iwram[addr & 32767];
      case 4:
        return this.#isIoMapped(offset) ? this.#ioRead16(offset & ~1, true) >>> (offset & 1) * 8 & 255 : null;
      case 5:
        return this.palette[addr & 1023];
      case 6: {
        const vramOffset = this.#vramOffset(addr);
        return vramOffset < 0 ? 0 : this.vram[vramOffset];
      }
      case 7:
        return this.oam[addr & 1023];
      case 8:
      case 9:
      case 10:
      case 11:
      case 12:
      case 13: {
        if (this.#isEeprom(addr)) {
          return null;
        }
        const romOffset = addr & 33554431;
        return romOffset < this.#rom.length ? this.#rom[romOffset] : null;
      }
      case 14:
      case 15:
        return this.#hasSaveWindow() ? this.#readSave8(addr) : null;
      default:
        return null;
    }
  }
  /**
   * Debugger write: store `bytes` at `address` in the backing arrays, bypassing the
   * hardware's write rules (a byte write to OAM is dropped by the bus, to VRAM it is
   * duplicated; a hex editor means the byte it typed) and firing no data watchpoint.
   * MMIO goes through the bus so the register's side effects apply. BIOS, ROM, EEPROM
   * and a save window with no chip are refused. Returns how many leading bytes were written.
   * The edited code is what runs next: see {@link refetchOverwrittenCode}.
   */
  poke(address, bytes) {
    let written = 0;
    for (let i = 0; i < bytes.length; i++) {
      const addr = address + i >>> 0;
      const value = bytes[i];
      switch (addr >>> 24 & 255) {
        case 2:
          this.ewram[addr & 262143] = value;
          break;
        case 3:
          this.iwram[addr & 32767] = value;
          break;
        case 4:
          if (!this.#isIoMapped(addr & 16777215)) {
            return written;
          }
          this.#mmioWrite8(addr, value);
          break;
        case 5:
          this.palette[addr & 1023] = value;
          break;
        case 6: {
          const vramOffset = this.#vramOffset(addr);
          if (vramOffset < 0) {
            return written;
          }
          this.vram[vramOffset] = value;
          break;
        }
        case 7:
          this.oam[addr & 1023] = value;
          break;
        case 14:
        case 15:
          if (this.#save.type === "sram") {
            this.sram[addr & SRAM_BYTES - 1] = value;
          } else if (this.#flash.size > 0) {
            this.#flash.poke8(addr, value);
          } else {
            return written;
          }
          break;
        default:
          return written;
      }
      written++;
    }
    this.refetchOverwrittenCode(address, written);
    return written;
  }
  /**
   * After a write from outside the machine (a debugger's or a script's) over `length` bytes at
   * `address`: when one of them lands, through any mirror, on the two opcodes the CPU has
   * fetched (at PC and after it), the CPU fetches them again, so the edited code runs. Only
   * external writes call this; a store the program makes keeps the fetched opcodes, as on
   * hardware.
   */
  refetchOverwrittenCode(address, length) {
    const cpu = this.#cpu;
    const width = cpu.cpsr & CPSR_THUMB ? 2 : 4;
    const fetched = this.#canonicalAddress((cpu.registers[15] & -width) >>> 0);
    for (let i = 0; i < length; i++) {
      if (this.#canonicalAddress(address + i >>> 0) - fetched >>> 0 < 2 * width) {
        cpu.flushPipeline();
        return;
      }
    }
  }
  /**
   * The region this bus decodes `address` to, or `null` when it decodes nothing.
   *
   * The `read*` methods below are the HARDWARE interface: they answer every address,
   * because the console does — an undecoded one reads as open bus, which on real
   * silicon is a value, not a fault. That is correct for the CPU and wrong for a
   * human or an agent, who gets a plausible number back from a question that had no
   * answer. Debug-facing callers use this first so they can refuse instead
   * (see `ScriptingEngine.read16`/`read32`/`readBytes`).
   *
   * "Decoded" is the test, not "distinct". The RAM regions mirror a small store
   * across their whole 16 MB window, and a read from a mirror is a real read — so
   * this reports the region rather than claiming the address is a mistake. What it
   * does catch is space nothing answers for: the holes in the BIOS and I/O regions,
   * region 0x01, everything from 0x10 up, and an offset past the end of the
   * cartridge actually loaded.
   *
   * Side-effect free — unlike a read, which can advance the EEPROM serial state.
   */
  describeAddress(address) {
    const addr = address >>> 0;
    const offset = addr & 16777215;
    switch (addr >>> 24 & 255) {
      case 0:
        return offset < BIOS_SIZE2 ? { region: "BIOS" } : null;
      case 2:
        return { region: "EWRAM" };
      case 3:
        return { region: "IWRAM" };
      case 4:
        return this.#isIoMapped(offset) ? { region: "MMIO" } : null;
      case 5:
        return { region: "palette RAM" };
      case 6:
        return { region: "VRAM" };
      case 7:
        return { region: "OAM" };
      case 8:
      case 9:
      case 10:
      case 11:
      case 12:
      case 13:
        if (this.#isEeprom(addr)) {
          return { region: "EEPROM" };
        }
        return (addr & 33554431) < this.#rom.length ? { region: "ROM" } : null;
      case 14:
      case 15:
        return { region: "SRAM" };
      default:
        return null;
    }
  }
  // ─── MemoryBus Implementation ─────────────────────────────────────
  read8(address) {
    const value = this.#read8(address);
    if (this.#readWatchpoints.length > 0) {
      this.#notifyRead(this.#canonicalAddress(address), value & 255, 1);
    }
    return value;
  }
  #read8(address) {
    const region = address >>> 24 & 255;
    switch (region) {
      case 0:
        return this.#readBios32(address & ~3) >>> (address & 3) * 8 & 255;
      case 2:
        return this.ewram[address & 262143];
      case 3:
        return this.iwram[address & 32767];
      case 4:
        return this.#mmioRead8(address);
      case 5:
        return this.palette[address & 1023];
      case 6: {
        const offset = this.#vramOffset(address);
        return offset < 0 ? 0 : this.vram[offset];
      }
      case 7:
        return this.oam[address & 1023];
      case 8:
      case 9:
      case 10:
      case 11:
      case 12:
        return this.#readRom8(address);
      case 13:
        return this.#readRom8(address);
      case 14:
      case 15:
        return this.#readSave8(address);
      default:
        return this.#openBus() >>> (address & 3) * 8 & 255;
    }
  }
  read16(address) {
    const value = this.#read16(address);
    if (this.#readWatchpoints.length > 0) {
      this.#notifyRead(this.#canonicalAddress(address & ~1), value & 65535, 2);
    }
    return value;
  }
  #read16(address) {
    const addr = address & ~1;
    const region = addr >>> 24 & 255;
    switch (region) {
      case 0:
        return this.#readBios32(addr & ~3) >>> (addr & 2) * 8 & 65535;
      case 2:
        return this.#read16From(this.ewram, addr & 262143);
      case 3:
        return this.#read16From(this.iwram, addr & 32767);
      case 4:
        return this.#mmioRead16(addr);
      case 5:
        return this.#read16From(this.palette, addr & 1023);
      case 6: {
        const offset = this.#vramOffset(addr);
        return offset < 0 ? 0 : this.#read16From(this.vram, offset);
      }
      case 7:
        return this.#read16From(this.oam, addr & 1023);
      case 8:
      case 9:
      case 10:
      case 11:
      case 12:
        return this.#readRom16(addr);
      case 13:
        return this.#isEeprom(addr) ? this.#eeprom.read() : this.#readRom16(addr);
      case 14:
      case 15: {
        const byte = this.#readSave8(address);
        return byte | byte << 8;
      }
      default:
        return this.#openBus() >>> (addr & 2) * 8 & 65535;
    }
  }
  read32(address) {
    const value = this.#read32(address);
    if (this.#readWatchpoints.length > 0) {
      this.#notifyRead(this.#canonicalAddress(address & ~3), value >>> 0, 4);
    }
    return value;
  }
  /** An opcode fetch reads what a load reads; read watchpoints see loads only. */
  fetch16(address) {
    return this.#read16(address);
  }
  fetch32(address) {
    return this.#read32(address);
  }
  #read32(address) {
    const addr = address & ~3;
    const region = addr >>> 24 & 255;
    switch (region) {
      case 0:
        return this.#readBios32(addr);
      case 2:
        return this.#read32From(this.ewram, addr & 262143);
      case 3:
        return this.#read32From(this.iwram, addr & 32767);
      case 4:
        return this.#mmioRead32(addr);
      case 5:
        return this.#read32From(this.palette, addr & 1023);
      case 6: {
        const offset = this.#vramOffset(addr);
        return offset < 0 ? 0 : this.#read32From(this.vram, offset);
      }
      case 7:
        return this.#read32From(this.oam, addr & 1023);
      case 8:
      case 9:
      case 10:
      case 11:
      case 12:
        return this.#readRom32(addr);
      case 13:
        return this.#isEeprom(addr) ? this.#eeprom.read() : this.#readRom32(addr);
      case 14:
      case 15: {
        const byte = this.#readSave8(address);
        return (byte | byte << 8 | byte << 16 | byte << 24) >>> 0;
      }
      default:
        return this.#openBus();
    }
  }
  write8(address, value) {
    const region = address >>> 24 & 255;
    let committed = true;
    switch (region) {
      case 2:
        this.ewram[address & 262143] = value;
        break;
      case 3:
        this.iwram[address & 32767] = value;
        break;
      case 4:
        this.onMmioWrite?.(address >>> 0, value & 255, 1);
        this.#mmioWrite8(address, value);
        break;
      case 5:
        {
          const a = address & 1022;
          this.palette[a] = value;
          this.palette[a + 1] = value;
        }
        break;
      case 6:
        {
          const a = this.#vramOffset(address);
          if (a < 0 || a >= this.#objVramBoundary()) {
            committed = false;
            break;
          }
          const aligned = a & ~1;
          this.vram[aligned] = value;
          this.vram[aligned + 1] = value;
        }
        break;
      case 14:
      case 15:
        committed = this.#writeSave8(address, value & 255);
        break;
      // OAM (0x07) ignores 8-bit writes; ROM/BIOS/unmapped regions are read-only.
      default:
        committed = false;
        break;
    }
    if (committed && this.#watchpoints.length > 0) {
      this.#notifyWrite(this.#canonicalAddress(address), value & 255, 1);
    }
  }
  write16(address, value) {
    const addr = address & ~1;
    const region = addr >>> 24 & 255;
    let committed = true;
    switch (region) {
      case 2:
        this.#write16To(this.ewram, addr & 262143, value);
        break;
      case 3:
        this.#write16To(this.iwram, addr & 32767, value);
        break;
      case 4:
        this.onMmioWrite?.(addr >>> 0, value & 65535, 2);
        this.#mmioWrite16(addr, value);
        break;
      case 5:
        this.#write16To(this.palette, addr & 1023, value);
        break;
      case 6: {
        const offset = this.#vramOffset(addr);
        if (offset < 0) {
          committed = false;
          break;
        }
        this.#write16To(this.vram, offset, value);
        break;
      }
      case 7:
        this.#write16To(this.oam, addr & 1023, value);
        break;
      case 13:
        if (this.#isEeprom(addr)) {
          this.#eeprom.write(value & 1);
        }
        committed = false;
        break;
      case 14:
      case 15:
        committed = this.#writeSave8(address, value >>> (address & 1) * 8 & 255);
        break;
      // ROM/BIOS/unmapped regions are read-only.
      default:
        committed = false;
        break;
    }
    if (committed && this.#watchpoints.length > 0) {
      this.#notifyWrite(this.#canonicalAddress(addr), value & 65535, 2);
    }
  }
  write32(address, value) {
    const addr = address & ~3;
    const region = addr >>> 24 & 255;
    let committed = true;
    switch (region) {
      case 2:
        this.#write32To(this.ewram, addr & 262143, value);
        break;
      case 3:
        this.#write32To(this.iwram, addr & 32767, value);
        break;
      case 4:
        this.onMmioWrite?.(addr >>> 0, value >>> 0, 4);
        this.#mmioWrite32(addr, value);
        break;
      case 5:
        this.#write32To(this.palette, addr & 1023, value);
        break;
      case 6: {
        const offset = this.#vramOffset(addr);
        if (offset < 0) {
          committed = false;
          break;
        }
        this.#write32To(this.vram, offset, value);
        break;
      }
      case 7:
        this.#write32To(this.oam, addr & 1023, value);
        break;
      case 13:
        if (this.#isEeprom(addr)) {
          this.#eeprom.write(value & 1);
        }
        committed = false;
        break;
      case 14:
      case 15:
        committed = this.#writeSave8(address, value >>> (address & 3) * 8 & 255);
        break;
      // ROM/BIOS/unmapped regions are read-only.
      default:
        committed = false;
        break;
    }
    if (committed && this.#watchpoints.length > 0) {
      this.#notifyWrite(this.#canonicalAddress(addr), value >>> 0, 4);
    }
  }
  // ─── Cartridge EEPROM (0x0D) ──────────────────────────────────────
  /**
   * Whether the EEPROM answers at `address`. The chip sits on the ROM's address bus and takes over
   * the top of it: all of 0x0D with a ROM of 16 MB or less, and 0x0DFFFF00 up with a larger one
   * (GBATEK "GBA Cart Backup EEPROM"). On a cartridge that declares SRAM or flash the ROM answers
   * there instead (mGBA memory.c GBALoad16, ROM2_EX). One that declares nothing is taken to have
   * an EEPROM, as mGBA's save autodetection enables it on the first write to 0x0D.
   */
  #isEeprom(address) {
    const type = this.#save.type;
    if (address >>> 24 !== EEPROM_REGION || type !== "eeprom" && type !== null) {
      return false;
    }
    return this.#rom.length <= LARGE_ROM_BYTES || (address & 33554431) >= LARGE_ROM_EEPROM_OFFSET;
  }
  // ─── Cartridge Save Window (0x0E) ─────────────────────────────────
  /** Whether a chip answers in the 0x0E window: SRAM and flash do, EEPROM is serial on 0x0D. */
  #hasSaveWindow() {
    return this.#save.type === "sram" || this.#flash.size > 0;
  }
  /**
   * The byte the chip behind the 0x0E window drives at `address`: SRAM mirrored every
   * 32 KB, the flash chip by its protocol, and 0xFF when no chip answers (mGBA GBALoad8,
   * jsmolka gba-tests save/none).
   */
  #readSave8(address) {
    if (this.#save.type === "sram") {
      return this.sram[address & SRAM_BYTES - 1];
    }
    return this.#flash.size > 0 ? this.#flash.read8(address) : 255;
  }
  /** Hand one byte to the chip behind the 0x0E window; false when no chip takes it. */
  #writeSave8(address, value) {
    if (this.#save.type === "sram") {
      this.sram[address & SRAM_BYTES - 1] = value;
      return true;
    }
    if (this.#flash.size > 0) {
      this.#flash.write8(address, value);
      return true;
    }
    return false;
  }
  // ─── Access Timing ────────────────────────────────────────────────
  /**
   * The game pak counts S accesses within one 128 KB block of its address space: an access at the
   * start of a block is an N access whatever came before it (GBATEK "GBA System Control": "The GBA forcefully uses non-sequential timing at the
   * beginning of each 128K-block of gamepak ROM"; NanoBoyAdvance bus.cc, `(address & 0x1FFFF) == 0`).
   */
  accessCycles(address, width, sequential) {
    const region = address >>> 24;
    if (sequential && region >= ROM_REGION && region < SRAM_REGION && (address & 131072 - width) === 0) {
      sequential = false;
    }
    if (width === 4) {
      return sequential ? this.#cyclesS32[region] : this.#cyclesN32[region];
    }
    return sequential ? this.#cyclesS16[region] : this.#cyclesN16[region];
  }
  /**
   * An opcode fetch outside the cartridge's ROM costs what a data access does. From the ROM it goes
   * through the prefetch unit, which serves it from its buffer when it has read it already.
   */
  fetchCycles(address, width, sequential) {
    const region = address >>> 24;
    if (region < ROM_REGION || region >= SRAM_REGION) {
      return this.dataCycles(address, width, sequential);
    }
    const price = this.accessCycles(address, width, sequential);
    const duty = width === 4 ? this.#cyclesS32[region] : this.#cyclesS16[region];
    return this.#prefetch.fetch(address, width, price, duty, this.#cpuInGamePak());
  }
  /**
   * A data access by the CPU or DMA. One to the cartridge or its save chip stops the prefetch
   * unit; one anywhere else lets the unit keep reading for the access's cycles.
   */
  dataCycles(address, width, sequential) {
    const region = address >>> 24;
    const price = this.accessCycles(address, width, sequential);
    if (region >= ROM_REGION && region <= SRAM_REGION + 1) {
      return this.#prefetch.stop(this.#cpuInGamePak()) + price;
    }
    this.#prefetch.step(price);
    return price;
  }
  /** Cycles in which nothing uses the bus: the prefetch unit has the cartridge to itself. */
  idle(cycles) {
    this.#prefetch.step(cycles);
  }
  /** Whether the CPU runs code from the cartridge's ROM. */
  #cpuInGamePak() {
    const pc = this.#cpu.registers[15];
    return pc >= CARTRIDGE_BASE2 && pc >>> 24 < SRAM_REGION;
  }
  /**
   * Rebuild the access prices from WAITCNT and memory control. EWRAM takes 15 minus memory control
   * bits 24-27 waits (GBATEK "Memory Control"; the BIOS's 0x0D gives 2). The value 15 locks up the
   * console; the bus charges 1 wait for it, the fastest setting.
   */
  #updateWaitStates() {
    const n16 = this.#cyclesN16;
    const s16 = this.#cyclesS16;
    const n32 = this.#cyclesN32;
    const s32 = this.#cyclesS32;
    n16.fill(1);
    s16.fill(1);
    n32.fill(1);
    s32.fill(1);
    const ewramWaits = Math.max(1, 15 - (this.#memoryControl >>> 24 & 15));
    n16[2] = s16[2] = 1 + ewramWaits;
    n32[2] = s32[2] = 2 * (1 + ewramWaits);
    for (const region of [5, 6]) {
      n32[region] = s32[region] = 2;
    }
    const waitcnt = this.#waitcnt;
    for (let ws = 0; ws < 3; ws++) {
      const n = 1 + ROM_N_WAITS[waitcnt >>> 2 + ws * 3 & 3];
      const s = 1 + ROM_S_WAITS[ws][waitcnt >>> 4 + ws * 3 & 1];
      for (const region of [8 + ws * 2, 9 + ws * 2]) {
        n16[region] = n;
        s16[region] = s;
        n32[region] = n + s;
        s32[region] = 2 * s;
      }
    }
    const sram = 1 + ROM_N_WAITS[waitcnt & 3];
    for (const region of [SRAM_REGION, SRAM_REGION + 1]) {
      n16[region] = s16[region] = sram;
      n32[region] = s32[region] = 2 * sram;
    }
    this.#prefetch.enabled = (waitcnt & WAITCNT_PREFETCH) !== 0;
  }
  // ─── Open Bus ─────────────────────────────────────────────────────
  /**
   * What a read of unmapped memory returns: the bus still carries the last value driven on it
   * (GBATEK "GBA Unpredictable Things"; mGBA GBALoadBad; NanoBoyAdvance Bus::ReadOpenBus). While
   * a DMA runs, and in the instruction right after it, that is the DMA's last unit. Otherwise it
   * is the CPU's last instruction fetch: in ARM state [$+8]. In Thumb state the fetch is the
   * halfword [$+4], and the other half of the word depends on the bus the code runs from: a 16-bit
   * bus repeats [$+4], the 32-bit BIOS and OAM buses carry the other halfword of [$+4]'s word, and
   * IWRAM pairs [$+4] with [$+2], the halfword it carried before (GBATEK OldLO/OldHI).
   */
  #openBus() {
    const cpu = this.#cpu;
    const thumb = (cpu.cpsr & CPSR_THUMB) !== 0;
    if (this.#dmaChannel >= 0 || cpu.registers[15] - (thumb ? 2 : 4) === this.#dmaPc) {
      return this.#dma.busValue;
    }
    const fetched = cpu.prefetchedOpcode;
    if (!thumb) {
      return fetched >>> 0;
    }
    const pc = cpu.registers[15] - 2 >>> 0;
    const decoded = cpu.decodedOpcode;
    switch (pc >>> 24) {
      case 0:
      case 7: {
        if (pc & 2) {
          return (decoded | fetched << 16) >>> 0;
        }
        const next = pc >>> 24 === 0 ? this.#read16From(this.#bios, pc + 6 & 16382) : this.#read16From(this.oam, pc + 6 & 1022);
        return (fetched | next << 16) >>> 0;
      }
      case 3:
        return pc & 2 ? (decoded | fetched << 16) >>> 0 : (fetched | decoded << 16) >>> 0;
      default:
        return (fetched | fetched << 16) >>> 0;
    }
  }
  /** The open-bus halfword on the lane `address` selects. */
  #openBus16(address) {
    return this.#openBus() >>> (address & 2) * 8 & 65535;
  }
  // ─── BIOS Access ──────────────────────────────────────────────────
  /**
   * The BIOS word at `address` (word-aligned). The BIOS answers only while the CPU executes in
   * it, and each such read sets the protection latch; a read from code anywhere else returns the
   * latch (GBATEK "BIOS Memory"; NanoBoyAdvance Bus::ReadBIOS). Past 16 KB a read returns open bus.
   */
  #readBios32(address) {
    if (address >= BIOS_SIZE2) {
      return this.#openBus();
    }
    if (this.#cpuInBios()) {
      this.#biosLatch = this.#read32From(this.#bios, address);
    }
    return this.#biosLatch;
  }
  /** Whether the CPU executes in the BIOS: registers[15], $+width while $ runs, is inside it. */
  #cpuInBios() {
    return this.#cpu.registers[15] < BIOS_SIZE2;
  }
  // ─── ROM Access ───────────────────────────────────────────────────
  // Past the end of the cartridge, the shared address/data lines still hold the halfword address
  // latched on them, so a halfword read returns (address / 2) & 0xFFFF (GBATEK "GBA Unpredictable
  // Things"; mGBA LOAD_CART).
  #readRom8(address) {
    const offset = address & 33554431;
    return offset < this.#rom.length ? this.#rom[offset] : address >>> 1 >>> (address & 1) * 8 & 255;
  }
  #readRom16(address) {
    const offset = address & 33554430;
    if (offset + 1 < this.#rom.length) {
      return this.#rom[offset] | this.#rom[offset + 1] << 8;
    }
    return address >>> 1 & 65535;
  }
  #readRom32(address) {
    const offset = address & 33554428;
    if (offset + 3 < this.#rom.length) {
      return (this.#rom[offset] | this.#rom[offset + 1] << 8 | this.#rom[offset + 2] << 16 | this.#rom[offset + 3] << 24) >>> 0;
    }
    return (address >>> 1 & 65535 | address + 2 >>> 1 << 16) >>> 0;
  }
  // ─── VRAM Mirroring ───────────────────────────────────────────────
  /**
   * Canonical (un-mirrored) address of the byte an access touches, so a read or write
   * through a region mirror matches watchpoints registered on the canonical address.
   */
  #canonicalAddress(address) {
    switch (address >>> 24 & 255) {
      case 2:
        return (33554432 | address & 262143) >>> 0;
      case 3:
        return (50331648 | address & 32767) >>> 0;
      case 5:
        return (83886080 | address & 1023) >>> 0;
      case 6: {
        const offset = this.#vramOffset(address);
        return offset < 0 ? address >>> 0 : (100663296 | offset) >>> 0;
      }
      case 7:
        return (117440512 | address & 1023) >>> 0;
      case 14:
      case 15:
        return (234881024 | address & (this.#save.type === "sram" ? SRAM_BYTES : FLASH_BANK_BYTES) - 1) >>> 0;
      default:
        return address >>> 0;
    }
  }
  /** Where OBJ VRAM starts: 0x10000 in the tile modes (0-2), 0x14000 in the bitmap modes (3-5). */
  #objVramBoundary() {
    return (this.mmioRegisters[0] & 7) >= 3 ? 81920 : 65536;
  }
  /**
   * The VRAM byte `address` selects, or -1 where nothing answers. VRAM is 96 KB in a 128 KB
   * window: 0x18000-0x1FFFF mirrors the 32 KB OBJ area at 0x10000-0x17FFF. In the bitmap modes,
   * where OBJ VRAM starts at 0x14000, the first half of that mirror (0x18000-0x1BFFF) reads 0 and
   * drops writes (mGBA LOAD_VRAM/STORE_VRAM; NanoBoyAdvance ReadVRAM_OBJ).
   */
  #vramOffset(address) {
    const offset = address & 131071;
    if (offset < 98304) {
      return offset;
    }
    if (offset < 114688 && this.#objVramBoundary() === 81920) {
      return -1;
    }
    return offset - 32768;
  }
  // ─── I/O Registers ────────────────────────────────────────────────
  // I/O sits on a 16-bit bus, so every access reaches a register through #ioRead16 and #ioWrite16
  // whatever its width: a byte access drives one byte lane of the halfword, and a word access two
  // halfwords (GBATEK "GBA I/O Map"; mGBA GBAIOWrite8/GBAIOWrite32). A register owned by a
  // subsystem is decoded by that subsystem; display registers live in mmioRegisters.
  /** Whether `offset` (into the I/O region) decodes to a register. */
  #isIoMapped(offset) {
    return offset < IO_SIZE || (offset & 65532) === MEMORY_CONTROL;
  }
  #mmioRead8(address) {
    return this.#ioRead16(address & 16777214, false) >>> (address & 1) * 8 & 255;
  }
  #mmioRead16(address) {
    return this.#ioRead16(address & 16777214, false);
  }
  #mmioRead32(address) {
    const offset = address & 16777212;
    return (this.#ioRead16(offset, false) | this.#ioRead16(offset + 2, false) << 16) >>> 0;
  }
  /**
   * The I/O halfword at `offset` (even) as the CPU reads it. With `peek`, as a debugger sees it:
   * the same value without side effects, the last write for a write-only register, and 0 where
   * the CPU would read open bus.
   */
  #ioRead16(offset, peek) {
    if (offset >= IO_SIZE) {
      if ((offset & 65532) === MEMORY_CONTROL) {
        return this.#memoryControl >>> (offset & 2) * 8 & 65535;
      }
      return peek ? 0 : this.#openBus16(offset);
    }
    switch (IO_BASE | offset) {
      case MMIO.DISPSTAT:
        return this.#display.readDispstat();
      case MMIO.VCOUNT:
        return this.#display.readVcount();
      case MMIO.KEYINPUT:
        return this.#input.readKeyInput();
      case MMIO.KEYCNT:
        return this.#input.readKeyCnt();
      case MMIO.IE:
        return this.#interrupts.readIe();
      case MMIO.IF:
        return this.#interrupts.readIf();
      case MMIO.IME:
        return this.#interrupts.readIme();
      case MMIO.WAITCNT:
        return this.#waitcnt;
      case MMIO.POSTFLG:
        return this.#postflg;
    }
    if (offset >= TIMERS_FIRST && offset < TIMERS_END) {
      const index = offset - TIMERS_FIRST >> 2;
      return offset & 2 ? this.#timers.readControl(index) : this.#timers.readCounter(index);
    }
    if (offset >= DMA_FIRST && offset < DMA_END) {
      return this.#dmaRead16(offset, peek);
    }
    if (isApuRegister(offset)) {
      return this.#apu.readRegister16(offset);
    }
    if (isSerialRegister(offset)) {
      return this.#serial.read16(offset);
    }
    const mask = IO_READ_MASKS[offset >> 1];
    if (mask >= 0) {
      return this.#latch16(offset) & mask;
    }
    if (peek) {
      return mask === WRITE_ONLY ? this.#latch16(offset) : 0;
    }
    return this.#openBus16(offset);
  }
  /**
   * DMA registers: SAD and DAD are write-only, CNT_L reads 0, CNT_H is readable (GBATEK "DMA
   * Transfers"). A peek shows the SAD, DAD and CNT_L latches.
   */
  #dmaRead16(offset, peek) {
    const index = (offset - DMA_FIRST) / 12 | 0;
    const register = (offset - DMA_FIRST) % 12;
    switch (register) {
      case 0:
      case 2:
        return peek ? this.#dma.readSrcLatch(index) >>> register * 8 & 65535 : this.#openBus16(offset);
      case 4:
      case 6:
        return peek ? this.#dma.readDstLatch(index) >>> (register - 4) * 8 & 65535 : this.#openBus16(offset);
      case 8:
        return peek ? this.#dma.readWordCountLatch(index) : 0;
      default:
        return this.#dma.readControl(index);
    }
  }
  /** The halfword the register file holds at `offset`. */
  #latch16(offset) {
    return this.mmioRegisters[offset] | this.mmioRegisters[offset + 1] << 8;
  }
  #mmioWrite8(address, value) {
    const byte = value & 255;
    this.#ioWrite16(address & 16777214, byte | byte << 8, address & 1 ? 65280 : 255);
  }
  #mmioWrite16(address, value) {
    this.#ioWrite16(address & 16777214, value & 65535, 65535);
  }
  #mmioWrite32(address, value) {
    const offset = address & 16777212;
    if (offset === FIFO_A || offset === FIFO_B) {
      this.#storeLatch(offset, value & 65535, 65535);
      this.#storeLatch(offset + 2, value >>> 16, 65535);
      this.#apu.writeRegister32(offset, value);
      return;
    }
    this.#ioWrite16(offset, value & 65535, 65535);
    this.#ioWrite16(offset + 2, value >>> 16, 65535);
  }
  /**
   * Write the byte lanes `mask` selects of the I/O halfword at `offset` (even). The register keeps
   * its other byte: each case merges the written lanes into what the register holds and hands its
   * owner the whole halfword. The owners whose bytes act on their own (IF, the serial port, the
   * sound registers) take the written lanes instead.
   */
  #ioWrite16(offset, value, mask) {
    if (offset >= IO_SIZE) {
      if ((offset & 65532) === MEMORY_CONTROL) {
        const shift = (offset & 2) * 8;
        this.#memoryControl = (merge(this.#memoryControl, value << shift, mask << shift) & MEMORY_CONTROL_MASK) >>> 0;
        this.#updateWaitStates();
      }
      return;
    }
    switch (IO_BASE | offset) {
      case MMIO.DISPSTAT:
        this.#display.writeDispstat(merge(this.#display.readDispstat(), value, mask));
        return;
      case MMIO.VCOUNT:
      case MMIO.KEYINPUT:
        return;
      // read-only
      case MMIO.KEYCNT:
        this.#input.writeKeyCnt(merge(this.#input.readKeyCnt(), value, mask));
        return;
      case MMIO.IE:
        this.#interrupts.writeIe(merge(this.#interrupts.readIe(), value, mask));
        return;
      case MMIO.IF:
        this.#interrupts.writeIf(value & mask);
        return;
      case MMIO.IME:
        this.#interrupts.writeIme(merge(this.#interrupts.readIme(), value, mask));
        return;
      case MMIO.WAITCNT:
        this.#waitcnt = merge(this.#waitcnt, value, mask) & 24575;
        this.#updateWaitStates();
        return;
      case MMIO.POSTFLG:
        if (!this.#cpuInBios()) {
          return;
        }
        if (mask & 255) {
          this.#postflg |= value & 1;
        }
        if (mask & 65280) {
          if (value & 32768) {
            this.#interrupts.stop();
          } else {
            this.#interrupts.halt();
          }
        }
        return;
    }
    if (offset >= TIMERS_FIRST && offset < TIMERS_END) {
      const index = offset - TIMERS_FIRST >> 2;
      if (offset & 2) {
        this.#timers.writeControl(index, merge(this.#timers.readControl(index), value, mask));
      } else {
        this.#timers.writeReload(index, merge(this.#timers.readReload(index), value, mask));
      }
      return;
    }
    if (offset >= DMA_FIRST && offset < DMA_END) {
      this.#dmaWrite16(offset, value, mask);
      return;
    }
    if (isApuRegister(offset)) {
      this.#apuWrite16(offset, value, mask);
      return;
    }
    if (isSerialRegister(offset)) {
      this.#serial.write16(offset, value, mask);
      return;
    }
    if (offset >= FIFO_A && offset < FIFO_A + 8) {
      this.#storeLatch(offset, value, mask);
      this.#apuWrite16(offset, value, mask);
      return;
    }
    if (IO_READ_MASKS[offset >> 1] === UNUSED) {
      return;
    }
    this.#storeLatch(offset, value, mask);
    if (offset >= 40 && offset <= 46) {
      this.onBgRefPointWrite?.(2, offset < 44);
    } else if (offset >= 56 && offset <= 62) {
      this.onBgRefPointWrite?.(3, offset < 60);
    }
  }
  /**
   * Sound registers and FIFOs: each byte has its own effect (a store to NRx3 sets frequency bits
   * only, and only the NRx4 byte restarts a channel), so the APU takes the lanes written at their
   * own width rather than a merged halfword (mGBA io.c GBAIOWrite8).
   */
  #apuWrite16(offset, value, mask) {
    if (mask === 65535) {
      this.#apu.writeRegister16(offset, value);
    } else if (mask === 255) {
      this.#apu.writeRegister8(offset, value & 255);
    } else {
      this.#apu.writeRegister8(offset + 1, value >>> 8);
    }
  }
  /** DMA registers: SAD and DAD are 32-bit latches written a halfword at a time. */
  #dmaWrite16(offset, value, mask) {
    const index = (offset - DMA_FIRST) / 12 | 0;
    const register = (offset - DMA_FIRST) % 12;
    switch (register) {
      case 0:
      case 2: {
        const shift = register * 8;
        this.#dma.writeSrcAddr(index, merge(this.#dma.readSrcLatch(index), value << shift, mask << shift));
        return;
      }
      case 4:
      case 6: {
        const shift = (register - 4) * 8;
        this.#dma.writeDstAddr(index, merge(this.#dma.readDstLatch(index), value << shift, mask << shift));
        return;
      }
      case 8:
        this.#dma.writeWordCount(index, merge(this.#dma.readWordCountLatch(index), value, mask));
        return;
      default:
        this.#dma.writeControl(index, merge(this.#dma.readControl(index), value, mask));
        return;
    }
  }
  /** Merge the written lanes into the register file's halfword at `offset`; returns the halfword. */
  #storeLatch(offset, value, mask) {
    const halfword = merge(this.#latch16(offset), value, mask);
    this.mmioRegisters[offset] = halfword & 255;
    this.mmioRegisters[offset + 1] = halfword >>> 8;
    return halfword;
  }
  // ─── Byte Array Helpers ───────────────────────────────────────────
  #read16From(arr, offset) {
    return arr[offset] | arr[offset + 1] << 8;
  }
  #read32From(arr, offset) {
    return (arr[offset] | arr[offset + 1] << 8 | arr[offset + 2] << 16 | arr[offset + 3] << 24) >>> 0;
  }
  #write16To(arr, offset, value) {
    arr[offset] = value & 255;
    arr[offset + 1] = value >> 8 & 255;
  }
  #write32To(arr, offset, value) {
    arr[offset] = value & 255;
    arr[offset + 1] = value >> 8 & 255;
    arr[offset + 2] = value >> 16 & 255;
    arr[offset + 3] = value >> 24 & 255;
  }
  /** Serialize to a plain snapshot (excludes bios and rom). */
  serialize() {
    return {
      ewram: new Uint8Array(this.ewram),
      iwram: new Uint8Array(this.iwram),
      palette: new Uint8Array(this.palette),
      vram: new Uint8Array(this.vram),
      oam: new Uint8Array(this.oam),
      sram: new Uint8Array(this.sram),
      mmioRegisters: new Uint8Array(this.mmioRegisters),
      hasSram: this.#hasSaveWindow(),
      waitcnt: this.#waitcnt,
      postflg: this.#postflg,
      lastBiosRead: this.#biosLatch,
      memoryControl: this.#memoryControl,
      prefetch: this.#prefetch.serialize(),
      dmaPc: this.#dmaPc,
      eeprom: this.#eeprom.serialize(),
      flash: this.#flash.serialize()
    };
  }
  /** Restore from a snapshot. BIOS and ROM must already be loaded. */
  deserialize(snap) {
    this.ewram.set(snap.ewram);
    this.iwram.set(snap.iwram);
    this.palette.set(snap.palette);
    this.vram.set(snap.vram);
    this.oam.set(snap.oam);
    this.sram.set(snap.sram.subarray(0, SRAM_BYTES));
    this.mmioRegisters.set(snap.mmioRegisters);
    this.#flash.deserialize(snap.flash ?? { data: snap.sram, unlock: 0, command: 0, bank: 0 });
    this.#waitcnt = snap.waitcnt;
    this.#postflg = snap.postflg;
    this.#biosLatch = snap.lastBiosRead >>> 0;
    this.#memoryControl = snap.memoryControl ?? MEMORY_CONTROL_RESET;
    this.#prefetch.deserialize(snap.prefetch);
    this.#dmaPc = snap.dmaPc ?? -1;
    this.#updateWaitStates();
    this.#eeprom.deserialize(snap.eeprom);
  }
  /** Reset all memory and registers */
  reset() {
    this.ewram.fill(0);
    this.iwram.fill(0);
    this.palette.fill(0);
    this.vram.fill(0);
    this.oam.fill(0);
    this.sram.fill(ERASED_BYTE);
    this.#eeprom.reset();
    this.#flash.reset();
    this.mmioRegisters.set(powerOnIoRegisters());
    this.#waitcnt = 0;
    this.#postflg = 0;
    this.#biosLatch = BIOS_LATCH_AFTER_BOOT;
    this.#memoryControl = MEMORY_CONTROL_RESET;
    this.#prefetch.reset();
    this.#dmaPc = -1;
    this.#updateWaitStates();
  }
};
var EepromState;
(function(EepromState2) {
  EepromState2[EepromState2["Idle"] = 0] = "Idle";
  EepromState2[EepromState2["ReceivingCommand"] = 1] = "ReceivingCommand";
  EepromState2[EepromState2["ReceivingAddress"] = 2] = "ReceivingAddress";
  EepromState2[EepromState2["ReceivingData"] = 3] = "ReceivingData";
  EepromState2[EepromState2["ReceivingStopBit"] = 4] = "ReceivingStopBit";
  EepromState2[EepromState2["SendingData"] = 5] = "SendingData";
  EepromState2[EepromState2["WriteReady"] = 6] = "WriteReady";
})(EepromState || (EepromState = {}));
var GbaEeprom = class {
  /** EEPROM data — 8KB max (64Kbit). 4Kbit uses only first 512 bytes. */
  #data = new Uint8Array(EEPROM_BYTES);
  /** Address bit length: 6 for 4Kbit, 14 for 64Kbit. 0 = not yet detected. */
  #addrBits = 0;
  /** How long an installed `.sav` was, which stands in for the chip's size until a transfer settles it. */
  #installedBytes = 0;
  #state = EepromState.Idle;
  #command = 0;
  // 0=write, 1=read
  #address = 0;
  #bitBuffer = 0n;
  // 64-bit data buffer
  #bitsReceived = 0;
  #sendBuffer = 0n;
  #sendPos = 0;
  reset() {
    this.#data.fill(255);
    this.#addrBits = 0;
    this.#installedBytes = 0;
    this.#idle();
  }
  /** Nothing in flight on the serial line: no half-clocked command carries over. */
  #idle() {
    this.#state = EepromState.Idle;
    this.#command = 0;
    this.#address = 0;
    this.#bitBuffer = 0n;
    this.#bitsReceived = 0;
    this.#sendBuffer = 0n;
    this.#sendPos = 0;
  }
  serialize() {
    return {
      data: new Uint8Array(this.#data),
      addrBits: this.#addrBits,
      installedBytes: this.#installedBytes,
      state: this.#state,
      command: this.#command,
      address: this.#address,
      bitBuffer: this.#bitBuffer.toString(),
      bitsReceived: this.#bitsReceived,
      sendBuffer: this.#sendBuffer.toString(),
      sendPos: this.#sendPos
    };
  }
  deserialize(snap) {
    this.#data.set(snap.data);
    this.#addrBits = snap.addrBits;
    this.#installedBytes = snap.installedBytes ?? 0;
    this.#state = snap.state;
    this.#command = snap.command;
    this.#address = snap.address;
    this.#bitBuffer = BigInt(snap.bitBuffer);
    this.#bitsReceived = snap.bitsReceived;
    this.#sendBuffer = BigInt(snap.sendBuffer);
    this.#sendPos = snap.sendPos;
  }
  /**
   * How many bytes this chip holds: 512 for a 4 Kbit cartridge, 8192 for a 64 Kbit one,
   * 0 while nothing has said which it is. The address width a transfer settles is what
   * says it; before any transfer there is only the length of the file someone installed,
   * which a padded `.sav` overstates — but overstating it is better than having no answer.
   */
  get saveBytes() {
    if (this.#addrBits !== 0) {
      return this.#addrBits === 6 ? 512 : EEPROM_BYTES;
    }
    return this.#installedBytes;
  }
  /** The chip's contents, as a `.sav` file holds them. */
  read8() {
    return new Uint8Array(this.#data);
  }
  /**
   * Put a `.sav` in the chip, erased past its end and with nothing in flight on the
   * line. The address width is left where it was — a file's size is no evidence of it,
   * since a 4 Kbit save padded out to 8 KB is a file several emulators write, and a
   * width taken from one is a width the cartridge then has to be wrong about. Only the
   * length is kept, for `saveBytes` to answer with until a transfer settles the width.
   */
  install(bytes) {
    this.#data.fill(255);
    this.#data.set(bytes);
    this.#installedBytes = bytes.length;
    this.#idle();
  }
  /** Write a single bit to the EEPROM serial interface */
  write(bit2) {
    switch (this.#state) {
      case EepromState.Idle:
        if (bit2 === 1) {
          this.#state = EepromState.ReceivingCommand;
          this.#bitsReceived = 0;
        }
        break;
      case EepromState.ReceivingCommand:
        this.#command = bit2;
        this.#state = EepromState.ReceivingAddress;
        this.#address = 0;
        this.#bitsReceived = 0;
        break;
      case EepromState.ReceivingAddress: {
        this.#address = this.#address << 1 | bit2;
        this.#bitsReceived++;
        if (this.#command === 1) {
          if (this.#bitsReceived > 15) {
            this.#idle();
          }
          break;
        }
        if (this.#addrBits === 0) {
          this.#addrBits = 6;
        }
        if (this.#bitsReceived === this.#addrBits) {
          this.#finishAddressPhase();
        }
        break;
      }
      case EepromState.ReceivingData:
        this.#bitBuffer = this.#bitBuffer << 1n | BigInt(bit2);
        this.#bitsReceived++;
        if (this.#bitsReceived === 64) {
          this.#state = EepromState.ReceivingStopBit;
        }
        break;
      case EepromState.ReceivingStopBit:
        if (this.#command === 0) {
          this.#executeWrite();
        }
        this.#state = EepromState.Idle;
        break;
      case EepromState.SendingData:
        break;
      case EepromState.WriteReady:
        this.#state = EepromState.Idle;
        break;
    }
  }
  /** Read a single bit from the EEPROM serial interface */
  read() {
    if (this.#state === EepromState.ReceivingAddress && this.#command === 1) {
      this.#settleAddressWidth();
    }
    if (this.#state === EepromState.SendingData) {
      if (this.#sendPos < 4) {
        this.#sendPos++;
        return 0;
      }
      const bitIndex = 63 - (this.#sendPos - 4);
      const bit2 = Number(this.#sendBuffer >> BigInt(bitIndex) & 1n);
      this.#sendPos++;
      if (this.#sendPos >= 68) {
        this.#state = EepromState.Idle;
      }
      return bit2;
    }
    return 1;
  }
  /**
   * The game is reading back what it just clocked in, so its read request is whole and
   * its length is what says how wide this cartridge addresses: 9 bits of request for a
   * 4 Kbit chip, 17 for a 64 Kbit one, the last of them the stop bit. The cartridge has
   * the final word on the width, so this is where it is settled.
   *
   * A turnaround at any other count is not the end of a request at all — the line is
   * carrying something it lost the framing of — so the chip goes idle for the next start
   * bit to pick it up again, rather than staying in an address phase that then eats
   * every request after it.
   */
  #settleAddressWidth() {
    const width = this.#bitsReceived - 1;
    if (width !== 6 && width !== 14) {
      this.#idle();
      return;
    }
    this.#addrBits = width;
    this.#address = this.#address >>> 1 & (1 << width) - 1;
    this.#finishAddressPhase();
  }
  #finishAddressPhase() {
    if (this.#command === 1) {
      this.#loadReadData();
      this.#state = EepromState.SendingData;
      this.#sendPos = 0;
    } else {
      this.#state = EepromState.ReceivingData;
      this.#bitBuffer = 0n;
      this.#bitsReceived = 0;
    }
  }
  /**
   * The 64-bit word goes out most significant byte first and the GBA is little-endian,
   * so the byte the game sends first is the last of the eight in memory — which is
   * where a `.sav` file keeps it too, and why `#data` is one.
   */
  #loadReadData() {
    const byteAddr = this.#address * 8;
    this.#sendBuffer = 0n;
    for (let i = 7; i >= 0; i--) {
      const byte = this.#data[byteAddr + i] ?? 255;
      this.#sendBuffer = this.#sendBuffer << 8n | BigInt(byte);
    }
  }
  #executeWrite() {
    const byteAddr = this.#address * 8;
    if (byteAddr + 8 > this.#data.length) {
      this.#state = EepromState.WriteReady;
      return;
    }
    for (let i = 0; i < 8; i++) {
      this.#data[byteAddr + i] = Number(this.#bitBuffer >> BigInt(i * 8) & 0xffn);
    }
    this.#state = EepromState.WriteReady;
  }
};

// node_modules/@gba-kit/gba-emulator/dist/timers.js
var TIMER_EVENT_IDS = [
  EventId.Timer0Overflow,
  EventId.Timer1Overflow,
  EventId.Timer2Overflow,
  EventId.Timer3Overflow
];
var TIMER_IRQ_FLAGS = [IrqFlag.Timer0, IrqFlag.Timer1, IrqFlag.Timer2, IrqFlag.Timer3];
var READ_OFFSET = 2;
var TimerController = class {
  #channels = [];
  #scheduler;
  #interrupts;
  constructor(scheduler, interrupts) {
    this.#scheduler = scheduler;
    this.#interrupts = interrupts;
    for (let i = 0; i < 4; i++) {
      this.#channels.push({
        counter: 0,
        reload: 0,
        prescaler: 0,
        cascade: false,
        irqEnable: false,
        enabled: false,
        lastUpdateCycle: 0
      });
    }
  }
  /** Set an overflow callback for a timer (used by DirectSound); it receives the overflow's cycle. */
  setOverflowCallback(index, callback) {
    this.#channels[index].onOverflow = callback;
  }
  /** Read timer counter (TM0CNT_L etc.): the count as of the read (see READ_OFFSET). */
  readCounter(index) {
    const ch = this.#channels[index];
    if (ch.enabled && !ch.cascade) {
      this.#syncCounter(index, this.#scheduler.currentCycle - READ_OFFSET);
    }
    return ch.counter & 65535;
  }
  /** The reload value as last written. TMxCNT_L reads the counter, so this is the write side's register. */
  readReload(index) {
    return this.#channels[index].reload;
  }
  /**
   * Write timer reload value (TM0CNT_L etc.). The counter takes it at its next start or overflow.
   * An overflow in an earlier cycle has already reloaded the old value, so it is serviced first;
   * one in the write's own cycle takes the new value (mgba-suite "Timer IRQ tests", FFFF: the
   * timer that overflows as TM0CNT_L is rewritten counts on from the value written).
   */
  writeReload(index, value) {
    const source = this.#countingTimer(index);
    if (source >= 0) {
      this.#serviceOverflowsBefore(source, this.#scheduler.currentCycle - 1);
    }
    this.#channels[index].reload = value & 65535;
  }
  /**
   * The running timer whose prescaler drives timer `index`: itself, or the one a count-up chain
   * starts at; -1 when none runs.
   */
  #countingTimer(index) {
    for (let i = index; i >= 0; i--) {
      const ch = this.#channels[i];
      if (!ch.enabled) {
        return -1;
      }
      if (!ch.cascade) {
        return i;
      }
    }
    return -1;
  }
  /** Read timer control (TM0CNT_H etc.). */
  readControl(index) {
    const ch = this.#channels[index];
    return ch.prescaler & 3 | (ch.cascade ? 1 << 2 : 0) | (ch.irqEnable ? 1 << 6 : 0) | (ch.enabled ? 1 << 7 : 0);
  }
  /**
   * Write timer control (TM0CNT_H etc.). Starting a timer loads the reload value. A running timer
   * whose prescaler or cascade bit changes keeps the count it has reached and goes on at the new
   * rate (mGBA timer.c GBATimerWriteTMCNT_HI). Either way the timer counts on its prescaler's grid
   * (see #prescalerTick).
   */
  writeControl(index, value) {
    const ch = this.#channels[index];
    const now = this.#scheduler.currentCycle;
    const wasEnabled = ch.enabled;
    const oldPrescaler = ch.prescaler;
    const oldCascade = ch.cascade;
    if (wasEnabled && !oldCascade) {
      this.#serviceOverflowsBefore(index, now);
      this.#syncCounter(index, now);
    }
    ch.prescaler = value & 3;
    ch.cascade = index > 0 && (value & 1 << 2) !== 0;
    ch.irqEnable = (value & 1 << 6) !== 0;
    ch.enabled = (value & 1 << 7) !== 0;
    if (!wasEnabled && ch.enabled) {
      ch.counter = ch.reload;
      ch.lastUpdateCycle = this.#prescalerTick(ch, now);
      if (!ch.cascade) {
        this.#scheduleOverflow(index);
      }
    } else if (wasEnabled && !ch.enabled) {
      this.#scheduler.cancel(TIMER_EVENT_IDS[index]);
    } else if (ch.enabled && (ch.prescaler !== oldPrescaler || ch.cascade !== oldCascade)) {
      ch.lastUpdateCycle = this.#prescalerTick(ch, now);
      if (ch.cascade) {
        this.#scheduler.cancel(TIMER_EVENT_IDS[index]);
      } else {
        this.#scheduleOverflow(index);
      }
    }
  }
  /**
   * The last tick of the timer's prescaler at or before `now`. The prescaler is a divider that runs
   * off the system clock all the time, so a timer started or switched between two of its ticks
   * counts its first step at the next one, less than a period after the write (mGBA timer.c
   * GBATimerWriteTMCNT_HI, `mTimingCurrentTime & ~tickMask`; NanoBoyAdvance timer.cc
   * OnControlWritten, `prescaler_offset = GetTimestampNow() & channel.mask`).
   */
  #prescalerTick(ch, now) {
    return now - now % TIMER_PRESCALERS[ch.prescaler];
  }
  /** Service the overflows that happened by `now` and still wait out READ_OFFSET, so a write at `now` follows them. */
  #serviceOverflowsBefore(index, now) {
    const id = TIMER_EVENT_IDS[index];
    while (this.#scheduler.dueCycle(id) - READ_OFFSET <= now) {
      const overflow = this.#scheduler.dueCycle(id) - READ_OFFSET;
      this.#scheduler.cancel(id);
      this.#onOverflow(index, overflow);
    }
  }
  /** Bring a non-cascade timer's counter up to the cycle `now`. */
  #syncCounter(index, now) {
    const ch = this.#channels[index];
    const elapsed = now - ch.lastUpdateCycle;
    const prescaler = TIMER_PRESCALERS[ch.prescaler];
    const ticks = Math.floor(elapsed / prescaler);
    if (ticks > 0) {
      ch.counter = ch.counter + ticks & 65535;
      ch.lastUpdateCycle += ticks * prescaler;
    }
  }
  /**
   * Schedule the next overflow, counted from the cycle the counter was last brought up to; its
   * event fires READ_OFFSET cycles after it.
   */
  #scheduleOverflow(index) {
    const ch = this.#channels[index];
    const ticksUntilOverflow = 65536 - ch.counter;
    const prescaler = TIMER_PRESCALERS[ch.prescaler];
    const overflow = ch.lastUpdateCycle + ticksUntilOverflow * prescaler;
    this.#scheduler.scheduleAt(TIMER_EVENT_IDS[index], overflow + READ_OFFSET, (due) => this.#onOverflow(index, due - READ_OFFSET));
  }
  /**
   * Handle a timer overflow that happened at the cycle `due`. The timer reloads and counts on from
   * that cycle, and its IRQ request carries it, so both hold whenever the event is serviced.
   */
  #onOverflow(index, due) {
    const ch = this.#channels[index];
    ch.counter = ch.reload;
    ch.lastUpdateCycle = due;
    if (ch.irqEnable) {
      this.#interrupts.requestInterrupt(TIMER_IRQ_FLAGS[index], due);
    }
    ch.onOverflow?.(due);
    if (index < 3) {
      const next = this.#channels[index + 1];
      if (next.enabled && next.cascade) {
        next.counter = next.counter + 1 & 65535;
        if (next.counter === 0) {
          this.#onOverflow(index + 1, due);
        }
      }
    }
    if (ch.enabled && !ch.cascade) {
      this.#scheduleOverflow(index);
    }
  }
  /** Serialize to a plain snapshot. */
  serialize() {
    return {
      channels: this.#channels.map((ch) => ({
        counter: ch.counter,
        reload: ch.reload,
        prescaler: ch.prescaler,
        cascade: ch.cascade,
        irqEnable: ch.irqEnable,
        enabled: ch.enabled,
        lastUpdateCycle: ch.lastUpdateCycle
      }))
    };
  }
  /** Restore from a snapshot. Overflow callbacks must be reinstalled by APU. */
  deserialize(snap) {
    for (let i = 0; i < 4; i++) {
      const ch = this.#channels[i];
      const s = snap.channels[i];
      ch.counter = s.counter;
      ch.reload = s.reload;
      ch.prescaler = s.prescaler;
      ch.cascade = s.cascade;
      ch.irqEnable = s.irqEnable;
      ch.enabled = s.enabled;
      ch.lastUpdateCycle = s.lastUpdateCycle;
    }
  }
  /**
   * After a snapshot restore: give every pending overflow event its callback back
   * at the cycle the snapshot recorded. Rescheduling from `counter` instead would
   * move the event by up to one prescaler period per restore, and the restored
   * machine would no longer replay the original.
   */
  reattachEvents() {
    for (let i = 0; i < 4; i++) {
      const ch = this.#channels[i];
      const id = TIMER_EVENT_IDS[i];
      if (this.#scheduler.isScheduled(id)) {
        this.#scheduler.reattach(id, (due) => this.#onOverflow(i, due - READ_OFFSET));
      } else if (ch.enabled && !ch.cascade) {
        this.#scheduleOverflow(i);
      }
    }
  }
  /** Reset all timers. */
  reset() {
    for (let i = 0; i < 4; i++) {
      const ch = this.#channels[i];
      ch.counter = 0;
      ch.reload = 0;
      ch.prescaler = 0;
      ch.cascade = false;
      ch.irqEnable = false;
      ch.enabled = false;
      ch.lastUpdateCycle = 0;
      ch.onOverflow = void 0;
      this.#scheduler.cancel(TIMER_EVENT_IDS[i]);
    }
  }
};

// node_modules/@gba-kit/gba-emulator/dist/write-source.js
function captureOrigin(pc, cpsr) {
  const rawPc = pc >>> 0;
  const thumb = (cpsr & 32) !== 0;
  return { pc: rawPc, instructionAddress: rawPc - (thumb ? 2 : 4) >>> 0, thumb };
}

// node_modules/@gba-kit/gba-emulator/dist/gba.js
var BIOS_IMAGE = buildBiosImage();
var CARTRIDGE_ENTRY = 134217728;
var Gba = class {
  scheduler;
  interrupts;
  timers;
  dma;
  input;
  bus;
  display;
  serial;
  ppu;
  apu;
  armCpu;
  #currentScanline = 0;
  #frameCount = 0;
  #running = false;
  /** Set when a `StopPredicate` or a CPU debug hook refused an instruction during the current run. */
  #stopped = false;
  #eventSink = null;
  constructor() {
    this.scheduler = new Scheduler();
    this.interrupts = new InterruptController(this.scheduler);
    this.timers = new TimerController(this.scheduler, this.interrupts);
    this.dma = new DmaController(this.scheduler, this.interrupts);
    this.input = new InputController(this.interrupts);
    this.bus = new GbaSystemBus();
    this.display = new DisplayStatus(this.bus.mmioRegisters, this.interrupts);
    this.serial = new SerialPort(this.bus.mmioRegisters, this.scheduler, this.interrupts);
    this.ppu = new Ppu();
    this.apu = new Apu(this.scheduler);
    this.armCpu = new ArmCpu(this.bus, {
      swiHandler: (cpu, swiNumber) => {
        const cycles = handleSwi(cpu, swiNumber);
        if (cycles !== null) {
          this.bus.latchBiosOpcode(BIOS_LATCH_AFTER_SWI);
        }
        return cycles;
      }
    });
    this.bus.connect({
      interrupts: this.interrupts,
      timers: this.timers,
      dma: this.dma,
      input: this.input,
      apu: this.apu,
      display: this.display,
      serial: this.serial,
      cpu: this.armCpu
    });
    this.apu.connectTimers(this.timers);
    this.apu.connectDma(this.dma);
    this.ppu.mmioRegisters = this.bus.mmioRegisters;
    this.bus.onBgRefPointWrite = (bgIndex, isX) => {
      this.ppu.reloadBgRefPoint(bgIndex, isX);
    };
    this.dma.setMemoryAccess({
      read16: (addr) => this.bus.read16(addr),
      read32: (addr) => this.bus.read32(addr),
      write16: (addr, val) => this.bus.write16(addr, val),
      write32: (addr, val) => this.bus.write32(addr, val),
      // Data-watchpoint attribution for DMA writes: the instruction that enables the channel.
      getOrigin: () => captureOrigin(this.armCpu.registers[15], this.armCpu.cpsr),
      setDmaSource: (channel, origin) => this.bus.setDmaSource(channel, origin),
      clearDmaSource: () => this.bus.clearDmaSource(),
      dataCycles: (addr, width, sequential) => this.bus.dataCycles(addr, width, sequential),
      idle: (cycles) => this.bus.idle(cycles)
    });
    this.bus.loadBios(BIOS_IMAGE);
    this.#skipBiosBoot();
    this.display.setScanline(0);
    this.#beginLine(this.scheduler.currentCycle);
  }
  /**
   * The machine as the BIOS's boot code leaves it when it jumps to the cartridge, where the
   * emulator starts instead of running a boot ROM it does not have (mGBA gba.c GBASkipBIOS and
   * io.c GBAIOInit; NanoBoyAdvance Core::SkipBootScreen):
   * - I/O: DISPCNT 0x0080 (forced blank), BG2 and BG3 PA and PD 0x0100, RCNT 0x8000, SOUNDBIAS
   *   0x0200 and POSTFLG 1. The boot code writes them, so they go through the bus while the CPU
   *   still sits at the reset vector, in the BIOS.
   * - CPU: the IRQ, SVC and SYS stacks of BOOT_STACK_POINTERS, SYS mode, ARM state, IRQs and FIQs
   *   enabled, PC at the cartridge's entry point.
   * The bus starts the BIOS read-protection latch at BIOS_LATCH_AFTER_BOOT.
   */
  #skipBiosBoot() {
    const cpu = this.armCpu;
    cpu.resetState();
    this.bus.write16(MMIO.DISPCNT, 128);
    for (const identity of [MMIO.BG2PA, MMIO.BG2PD, MMIO.BG3PA, MMIO.BG3PD]) {
      this.bus.write16(identity, 256);
    }
    this.bus.write16(MMIO.RCNT, 32768);
    this.bus.write16(MMIO.SOUNDBIAS, 512);
    this.bus.write8(MMIO.POSTFLG, 1);
    for (const [mode, sp] of BOOT_STACK_POINTERS) {
      cpu.switchMode(mode);
      cpu.registers[13] = sp;
    }
    cpu.switchMode(MODE_SYS);
    cpu.cpsr = MODE_SYS;
    cpu.registers[15] = CARTRIDGE_ENTRY;
  }
  /** Load a ROM into the system */
  loadRom(data) {
    this.bus.loadRom(data);
  }
  /** Press a button */
  pressButton(button) {
    this.input.press(button);
  }
  /** Release a button */
  releaseButton(button) {
    this.input.release(button);
  }
  /**
   * Observe hardware events (interrupt requests and entries, DMA transfers, I/O
   * writes, VBlank/HBlank, halts). One sink, or null to stop observing; the
   * subsystems' hooks stay unset when nobody listens so the hot paths pay nothing.
   */
  set onHardwareEvent(sink) {
    this.#eventSink = sink;
    this.interrupts.onRequest = sink ? (flag) => sink({ kind: "irq-request", flag }) : null;
    this.dma.onTransfer = sink ? (channel, info) => sink({ kind: "dma", channel, info }) : null;
    this.bus.onMmioWrite = sink ? (address, value, size) => sink({ kind: "mmio-write", address, value, size }) : null;
  }
  get onHardwareEvent() {
    return this.#eventSink;
  }
  /** Hardware frames completed since reset (a frame ends when the scanline wraps to 0). */
  get frameCount() {
    return this.#frameCount;
  }
  /** The scanline the PPU is on (0–227; 160–227 is VBlank). */
  get scanline() {
    return this.#currentScanline;
  }
  /**
   * Run until the current hardware frame ends (the scanline wraps to 0), or until
   * `shouldStop` says so. After a stop, the next call finishes the SAME frame: frames
   * stay aligned to the hardware however often the debugger interrupts them.
   */
  runFrame(shouldStop) {
    const target = this.#frameCount + 1;
    return this.#run(() => this.#frameCount >= target, shouldStop);
  }
  /** Run until the PPU moves to the next scanline (or the frame ends), or until `shouldStop`. */
  runScanline(shouldStop) {
    const line = this.#currentScanline;
    const frame = this.#frameCount;
    return this.#run(() => this.#currentScanline !== line || this.#frameCount !== frame, shouldStop);
  }
  /** The emulation loop: advance the whole machine until `done`, `shouldStop`, or the CPU gives up. */
  #run(done, shouldStop) {
    this.#running = true;
    this.#stopped = false;
    let outcome = "done";
    const scheduler = this.scheduler;
    while (this.#running && !done()) {
      if (scheduler.runNextDueEvent()) {
        continue;
      }
      if (this.interrupts.halted) {
        if (shouldStop?.()) {
          outcome = "stopped";
          break;
        }
        const next = scheduler.nextEventCycle;
        if (next === Infinity) {
          outcome = "stalled";
          break;
        }
        this.bus.idle(next - scheduler.currentCycle);
        scheduler.advance(next - scheduler.currentCycle);
      } else {
        this.#runCpu(shouldStop);
      }
      if (this.#stopped) {
        outcome = "stopped";
        break;
      }
      if (!this.#running) {
        outcome = "halted";
        break;
      }
    }
    this.#running = false;
    return outcome;
  }
  /**
   * Run the CPU until the next event is due, moving the clock after each instruction (see
   * scheduler.ts), so an event that an I/O access schedules ahead of the others ends the run on time.
   */
  #runCpu(shouldStop) {
    const cpu = this.armCpu;
    const scheduler = this.scheduler;
    const limit = scheduler.currentCycle + CYCLES_PER_SCANLINE;
    while (scheduler.currentCycle < scheduler.nextEventCycle && scheduler.currentCycle < limit) {
      if (this.interrupts.irqPending() && this.#handleIrq()) {
        continue;
      }
      if (this.interrupts.halted) {
        this.#eventSink?.({ kind: "halt" });
        break;
      }
      if (shouldStop?.()) {
        this.#stopped = true;
        break;
      }
      const cycles = cpu.step();
      if (cpu.refused) {
        this.#stopped = true;
        break;
      }
      if (cpu.halted) {
        this.#running = false;
        break;
      }
      scheduler.advance(cycles);
    }
  }
  /** Handle an IRQ by switching the CPU to the IRQ handler; returns whether the CPU took it. */
  #handleIrq() {
    if (this.armCpu.irqDisabled()) {
      return false;
    }
    this.#eventSink?.({ kind: "irq-enter", pc: this.armCpu.registers[15] });
    this.scheduler.advance(this.armCpu.enterIrq());
    return true;
  }
  // ─── Scanline Timing ──────────────────────────────────────────────
  /**
   * A line began at the cycle `lineStart`: the PPU takes its line-start state (affine reference
   * points, mosaic counters, window flip-flops, the OBJ line), latches DISPCNT DISPCNT_LATCH_CYCLE
   * later, and HBlank comes HBLANK_START_CYCLE later.
   */
  #beginLine(lineStart) {
    this.ppu.beginScanline(this.#currentScanline, this.bus);
    this.scheduler.scheduleAt(EventId.DispcntLatch, lineStart + DISPCNT_LATCH_CYCLE, () => this.#onDispcntLatch());
    this.scheduler.scheduleAt(EventId.HBlank, lineStart + HBLANK_START_CYCLE, (due) => this.#onHBlank(due));
  }
  #onDispcntLatch() {
    this.ppu.latchDispcnt(this.#currentScanline, this.bus);
  }
  #onHBlank(due) {
    if (this.#currentScanline < VISIBLE_SCANLINES) {
      this.ppu.renderScanline(this.#currentScanline, this.bus);
    }
    this.#eventSink?.({ kind: "hblank", scanline: this.#currentScanline });
    this.display.enterHBlank(due);
    if (this.#currentScanline < VISIBLE_SCANLINES) {
      this.dma.trigger(DmaStartTiming.HBlank, due);
    }
    this.scheduler.scheduleAt(EventId.HBlankEnd, due + CYCLES_PER_SCANLINE - HBLANK_START_CYCLE, (end) => this.#onHBlankEnd(end));
  }
  #onHBlankEnd(due) {
    this.display.leaveHBlank();
    this.#currentScanline++;
    if (this.#currentScanline === TOTAL_SCANLINES) {
      this.#currentScanline = 0;
      this.#frameCount++;
    }
    this.display.setScanline(this.#currentScanline, due);
    this.dma.triggerVideoCapture(this.#currentScanline, due);
    if (this.#currentScanline === VISIBLE_SCANLINES) {
      this.#onVBlankStart(due);
    }
    this.#beginLine(due);
  }
  #onVBlankStart(due) {
    this.#eventSink?.({ kind: "vblank" });
    this.display.enterVBlank(due);
    this.dma.trigger(DmaStartTiming.VBlank, due);
  }
  // ─── Save State ─────────────────────────────────────────────────
  /** Serialize the entire emulator state to a snapshot. */
  serialize() {
    return {
      version: 1,
      cpu: this.armCpu.serialize(),
      currentScanline: this.#currentScanline,
      frameCount: this.#frameCount,
      scheduler: this.scheduler.serialize(),
      interrupts: this.interrupts.serialize(),
      timers: this.timers.serialize(),
      dma: this.dma.serialize(),
      input: this.input.serialize(),
      bus: this.bus.serialize(),
      ppu: this.ppu.serialize(),
      apu: this.apu.serialize()
    };
  }
  /**
   * Restore from a snapshot. ROM/BIOS must already be loaded.
   *
   * Scheduled events come back at exactly the cycles the snapshot recorded — only
   * their callbacks (which cannot be serialized) are reattached. Running K frames
   * from a restored snapshot therefore yields the same machine as running K frames
   * from the original — what replay-based rewind relies on.
   */
  deserialize(snap) {
    this.#running = false;
    this.#stopped = false;
    this.#currentScanline = snap.currentScanline;
    this.#frameCount = snap.frameCount ?? 0;
    this.interrupts.deserialize(snap.interrupts);
    this.input.deserialize(snap.input);
    this.scheduler.deserialize(snap.scheduler);
    this.timers.deserialize(snap.timers);
    this.dma.deserialize(snap.dma);
    this.bus.deserialize(snap.bus);
    this.ppu.deserialize(snap.ppu);
    if (snap.apu) {
      this.apu.deserialize(snap.apu);
    } else {
      this.apu.reset();
    }
    if (snap.cpu) {
      this.armCpu.deserialize(snap.cpu);
    }
    this.#reattachSchedulerCallbacks();
  }
  /** Give every pending event its callback back, without moving it. */
  #reattachSchedulerCallbacks() {
    if (this.scheduler.isScheduled(EventId.HBlank)) {
      this.scheduler.reattach(EventId.HBlank, (due) => this.#onHBlank(due));
    }
    if (this.scheduler.isScheduled(EventId.HBlankEnd)) {
      this.scheduler.reattach(EventId.HBlankEnd, (due) => this.#onHBlankEnd(due));
    }
    if (this.scheduler.isScheduled(EventId.DispcntLatch)) {
      this.scheduler.reattach(EventId.DispcntLatch, () => this.#onDispcntLatch());
    }
    this.interrupts.reattachEvents();
    this.timers.reattachEvents();
    this.dma.reattachEvents();
    this.serial.reattachEvents();
  }
  /** Stop emulation */
  stop() {
    this.#running = false;
  }
  /** Reset the entire system */
  reset() {
    this.#running = false;
    this.#stopped = false;
    this.#currentScanline = 0;
    this.#frameCount = 0;
    this.scheduler.reset();
    this.interrupts.reset();
    this.timers.reset();
    this.dma.reset();
    this.input.reset();
    this.bus.reset();
    this.ppu.reset();
    this.apu.reset();
    this.#skipBiosBoot();
    this.display.setScanline(0);
    this.#beginLine(this.scheduler.currentCycle);
  }
};

// node_modules/@gba-kit/debug-info/dist/unwind/prologue.js
var CALL_WRITES = [0, 1, 2, 3, 14];
var CALL_SCRATCH = [...CALL_WRITES, 12];

// node_modules/@gba-kit/gba-emulator/dist/scripting.js
var BUTTON_MAP = {
  a: GbaButton.A,
  b: GbaButton.B,
  select: GbaButton.Select,
  start: GbaButton.Start,
  right: GbaButton.Right,
  left: GbaButton.Left,
  up: GbaButton.Up,
  down: GbaButton.Down,
  r: GbaButton.R,
  l: GbaButton.L
};

// src/gba-local.mjs
var WIDTH = 240;
var HEIGHT = 160;
var FRAME_HZ = 16777216 / 280896;
var MAX_ROM = 32 * 1024 * 1024;
var hex = (a) => Array.from(a, (x) => x.toString(16).padStart(2, "0")).join("");
var sha = async (a) => hex(new Uint8Array(await crypto.subtle.digest("SHA-256", a)));
var CORE_ID = "gba-kit-0.9.0-local-single-device-v1";
async function inspectGBA(rom2) {
  if (!(rom2 instanceof Uint8Array) || rom2.length < 192 || rom2.length > MAX_ROM || rom2.length % 4) throw Error("Invalid raw local GBA ROM length");
  if (rom2[178] !== 150 || (rom2.subarray(160, 189).reduce((s, x) => s + x, 0) + rom2[189] + 25 & 255) !== 0) throw Error("Invalid GBA header checksum or fixed byte");
  return { system: "GBA", core: CORE_ID, width: WIDTH, height: HEIGHT, clockHz: FRAME_HZ, romHash: await sha(rom2), link: false, persistence: "none", audio: "muted" };
}
function convertMask(m) {
  if (!Number.isInteger(m) || m < 0 || m > 1023 || (m & 3) === 3 || (m & 12) === 12) throw Error("Invalid 10-bit controller mask");
  const order = [5, 4, 6, 7, 0, 1, 9, 8, 2, 3];
  let r = 0;
  for (let i = 0; i < 10; i++) if (m & 1 << i) r |= 1 << order[i];
  return r;
}
async function createLocalGba(rom2) {
  const info = await inspectGBA(rom2), gba2 = new Gba();
  gba2.loadRom(rom2.slice());
  let closed = false;
  const open = () => {
    if (closed) throw Error("Local session closed");
  };
  return {
    info,
    advance(mask) {
      open();
      gba2.input.setButtons(convertMask(mask));
      if (gba2.runFrame() !== "done") throw Error("GBA stopped before frame completion");
      return gba2.frameCount;
    },
    pixels() {
      open();
      return gba2.ppu.getFramebuffer().slice();
    },
    save() {
      open();
      return gba2.serialize();
    },
    restore(state) {
      open();
      gba2.deserialize(state);
    },
    close() {
      closed = true;
    }
  };
}

// src/gba-worker.mjs
var gba = null;
var rom = null;
var chain = Promise.resolve();
function reply(rid, value, transfer = []) {
  postMessage({ rid, ok: true, value }, transfer);
}
function pixels(rid, value = {}) {
  const p = gba.pixels();
  reply(rid, { ...value, pixels: p.buffer }, [p.buffer]);
}
async function dispatch({ rid, op, bytes, mask = 0, frames = 1 }) {
  if (!Number.isSafeInteger(rid)) throw Error("Invalid request");
  if (op === "load") {
    gba?.close();
    gba = null;
    rom = null;
    if (!(bytes instanceof ArrayBuffer) || bytes.byteLength > MAX_ROM) throw Error("Invalid local file");
    rom = new Uint8Array(bytes);
    gba = await createLocalGba(rom);
    for (let i = 0; i < 4; i++) gba.advance(0);
    return pixels(rid, { info: gba.info, frame: 4 });
  }
  if (!gba) throw Error("Select a local ROM");
  if (op === "restart") {
    gba.close();
    gba = await createLocalGba(rom);
    return pixels(rid, { frame: 0 });
  }
  if (op === "close") {
    gba.close();
    gba = null;
    rom = null;
    return reply(rid, { closed: true });
  }
  if (op !== "tick" || !Number.isInteger(frames) || frames < 1 || frames > 4) throw Error("Invalid local-only operation");
  let f;
  for (let i = 0; i < frames; i++) f = gba.advance(mask);
  return pixels(rid, { frame: f });
}
onmessage = (e) => {
  const m = e.data;
  chain = chain.then(() => dispatch(m)).catch((err) => postMessage({ rid: m?.rid, ok: false, error: String(err.message || err) }));
};
