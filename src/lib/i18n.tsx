import React, { createContext, useContext, useState } from 'react';
import { Globe } from 'lucide-react';

export type Language = 'en' | 'ko' | 'th';

const LANG_SESSION_KEY = 'queueflow_lang_v1';

function detectInitialLanguage(): Language {
  if (typeof window === 'undefined') return 'en';
  const saved = sessionStorage.getItem(LANG_SESSION_KEY);
  if (saved === 'en' || saved === 'ko' || saved === 'th') {
    return saved;
  }
  const navLang = (navigator.language || '').toLowerCase();
  if (navLang.startsWith('ko')) return 'ko';
  if (navLang.startsWith('th')) return 'th';
  return 'en';
}

export const LANGUAGE_OPTIONS: { code: Language; label: string }[] = [
  { code: 'en', label: 'EN' },
  { code: 'ko', label: '한국어' },
  { code: 'th', label: 'ไทย' },
];

export const TRANSLATIONS = {
  en: {
    liveSyncActive: 'Live Queue Sync Active',
    liveSyncShort: 'Live Sync',
    poweredBy: 'Powered by QueueFlow • Real-time sync via Supabase Realtime',
    // Join page
    joinTitle: 'Join the Queue',
    digitalTicketTitle: 'Your Digital Ticket',
    joinSubtitle: 'Enter your details below to reserve your spot in line.',
    ticketSubtitle:
      'Keep this page open — your position updates automatically in real time.',
    currentlyWaiting: 'Currently Waiting',
    partyInLine: 'party in line',
    partiesInLine: 'parties in line',
    estWait: 'Est. Wait',
    mins: 'mins',
    min: 'min',
    yourName: 'Your Name',
    namePlaceholder: 'e.g., Alex Morgan',
    nameRequired: 'Please enter your name to get a ticket.',
    minOnePerson: 'Please enter at least 1 person.',
    numberOfPeople: 'Number of People',
    prefixRuleHint: '1–2: A • 3–4: B • 5+: C',
    personUnit: 'person',
    peopleUnit: 'people',
    tableUnit: 'table',
    tablesUnit: 'tables',
    ticketPrefixLabel: 'Ticket Prefix',
    getQueueTicket: 'Get Queue Ticket',
    issuingTicket: 'Issuing Ticket...',
    queueTicket: 'Queue Ticket',
    joinedAtPrefix: 'Joined',
    ticketNumber: 'Ticket Number',
    aheadOfYou: 'Ahead of You',
    groupAhead: 'group ahead',
    groupsAhead: 'groups ahead',
    estWaitTime: 'Est. Wait Time',
    perGroupSuffix: '/ group',
    statusWaiting: 'Waiting in Queue',
    statusServing: 'Now Serving',
    statusCompleted: 'Completed',
    statusSkipped: 'Skipped',
    counterLabel: 'Counter',
    itsYourTurn: "It's your turn!",
    proceedToCounter: 'Please proceed directly to Counter',
    proceedToCounterGeneric: 'Please head to the service counter now.',
    serviceCompleteTitle: 'Service Complete',
    serviceCompleteDesc:
      'Thank you for visiting! You can start a new ticket whenever you need.',
    ticketSkippedTitle: 'Ticket Skipped (No-Show)',
    ticketSkippedDesc:
      'Please speak with a staff member or join the queue again.',
    nextInLineTitle: "You're next in line!",
    nextInLineDesc:
      "There is no one ahead of you. Please stay nearby so you don't miss your call.",
    getNewTicket: 'Get a New Ticket',
    leaveQueue: 'Leave Queue',
    leavingQueue: 'Leaving Queue...',
    // Staff lock & dashboard
    staffAccess: 'Staff Access',
    staffAccessDesc: 'Staff only. Please enter the passcode.',
    staffPasscode: 'Staff Passcode',
    enterPasscode: 'Enter passcode',
    wrongPasscode: 'Incorrect passcode. Please try again.',
    unlockDashboard: 'Unlock Dashboard',
    staffDashboard: 'Staff Dashboard',
    staffDashboardDesc:
      'Manage counter assignments, call waiting guests, and sync updates live.',
    waitingMetric: 'Waiting',
    servingMetric: 'Serving',
    doneMetric: 'Done',
    skippedMetric: 'Skipped',
    resetDailyQueue: 'Reset Daily Queue',
    lock: 'Lock',
    activeCounterStation: 'Active Counter Station',
    idle: 'Idle',
    callNextTicket: 'Call Next Ticket',
    completeOrSkipFirst: 'Complete or skip current ticket first',
    noCustomersWaiting: 'No customers currently waiting',
    assignsOldestTo: 'Assigns oldest waiting party to',
    currentlyServing: 'Currently Serving',
    activeTicket: 'Active Ticket',
    servingNow: 'Serving Now',
    customer: 'Customer',
    partySize: 'Party Size',
    timeSinceJoin: 'Time since join',
    markCompleted: 'Mark Completed',
    noShowSkip: 'No-Show / Skip',
    counterReadySuffix: 'is Ready',
    counterReadyWithWaiting:
      'Click "Call Next Ticket" above to call the next party in line.',
    counterReadyEmpty:
      'No guests are currently waiting. New arrivals from /join will appear automatically.',
    activeOnOtherCounters: 'Active on Other Counters',
    waitingList: 'Waiting List',
    oldestCalledNext: 'Oldest ticket is called next',
    partySingular: 'party',
    partyPlural: 'parties',
    colTicket: 'Ticket',
    colCustomer: 'Customer',
    colPartySize: 'Party Size',
    colWaitingTime: 'Waiting Time',
    colJoinedAt: 'Joined At',
    nextTag: '#1 Next',
    noWaitingParties: 'No parties in the waiting queue',
    waitingEmptyHint: 'Customers joining on /join will appear here instantly.',
    resetModalTitle: 'Reset Daily Queue?',
    resetModalDesc:
      'This will clear all waiting, serving, completed, and skipped tickets across all open devices and reset ticket numbering back to A-001. This action cannot be undone.',
    cancel: 'Cancel',
    confirmReset: 'Confirm Reset',
    resetting: 'Resetting...',
    // Display board
    queueStatusBoard: 'Queue Status Board',
    displaySubtitle:
      'Please watch for your ticket number and proceed to the assigned counter',
    enableSound: 'Enable Sound',
    soundOn: 'Sound On',
    nowServingHeading: 'Now Serving',
    nowServingSub: 'Active tickets called to service counters',
    counterActive: 'Counter Active',
    countersActive: 'Counters Active',
    standByTitle: 'Stand By — Waiting for Next Call',
    noCustomersInQueue: 'No customers currently in the queue.',
    waitingInLineSuffix: 'waiting in line.',
    justCalled: 'Just Called',
    servingBadge: 'Serving',
    proceedToLabel: 'Proceed To',
    nextInLineHeading: 'Next in Line',
    upcomingTicketsSub: 'Upcoming waiting tickets',
    noTicketsWaiting: 'No tickets waiting',
    joinAnytimeAt: 'Guests can join anytime at',
    upNext: 'Up Next',
    moreWaitingSuffix: 'more waiting in queue',
  },
  ko: {
    liveSyncActive: '실시간 대기열 연동 중',
    liveSyncShort: '실시간 연동',
    poweredBy: 'Powered by QueueFlow • Supabase Realtime 실시간 동기화',
    joinTitle: '대기열 등록',
    digitalTicketTitle: '모바일 대기 번호표',
    joinSubtitle: '이름과 인원수를 입력하고 번호표를 발급받으세요.',
    ticketSubtitle:
      '이 화면을 열어두시면 내 대기 순서가 실시간으로 자동 업데이트됩니다.',
    currentlyWaiting: '현재 대기 팀',
    partyInLine: '팀 대기 중',
    partiesInLine: '팀 대기 중',
    estWait: '예상 대기',
    mins: '분',
    min: '분',
    yourName: '성함',
    namePlaceholder: '예: 홍길동',
    nameRequired: '번호표를 받으려면 이름을 입력해 주세요.',
    minOnePerson: '최소 1명 이상 입력해 주세요.',
    numberOfPeople: '인원수',
    prefixRuleHint: '1~2명: A • 3~4명: B • 5명+: C',
    personUnit: '명',
    peopleUnit: '명',
    tableUnit: '테이블',
    tablesUnit: '테이블',
    ticketPrefixLabel: '번호표 구분',
    getQueueTicket: '번호표 발급받기',
    issuingTicket: '번호표 발급 중...',
    queueTicket: '대기 번호표',
    joinedAtPrefix: '접수',
    ticketNumber: '번호표',
    aheadOfYou: '내 앞 대기',
    groupAhead: '팀 대기 중',
    groupsAhead: '팀 대기 중',
    estWaitTime: '예상 대기 시간',
    perGroupSuffix: '/ 팀당',
    statusWaiting: '대기 중',
    statusServing: '호출 중',
    statusCompleted: '입장 완료',
    statusSkipped: '건너뜀',
    counterLabel: '카운터',
    itsYourTurn: '입장하실 차례입니다!',
    proceedToCounter: '번 카운터로 바로 이동해 주세요.',
    proceedToCounterGeneric: '안내 카운터로 바로 이동해 주세요.',
    serviceCompleteTitle: '안내가 완료되었습니다',
    serviceCompleteDesc:
      '이용해 주셔서 감사합니다! 필요할 때 새 번호표를 발급받을 수 있습니다.',
    ticketSkippedTitle: '호출 건너뜀 (미응답)',
    ticketSkippedDesc:
      '직원에게 문의하시거나 다시 대기열에 등록해 주세요.',
    nextInLineTitle: '곧 다음 순서입니다!',
    nextInLineDesc:
      '앞에 대기 중인 팀이 없습니다. 호출을 놓치지 않도록 근처에서 대기해 주세요.',
    getNewTicket: '새 번호표 받기',
    leaveQueue: '대기 취소하기',
    leavingQueue: '취소 처리 중...',
    staffAccess: '직원 전용 접속',
    staffAccessDesc: '직원 전용 페이지입니다. 비밀번호를 입력해 주세요.',
    staffPasscode: '직원 비밀번호',
    enterPasscode: '비밀번호 입력',
    wrongPasscode: '비밀번호가 올바르지 않습니다. 다시 입력해 주세요.',
    unlockDashboard: '대시보드 열기',
    staffDashboard: '직원 관리 대시보드',
    staffDashboardDesc:
      '카운터 배정, 다음 손님 호출, 대기 현황을 실시간으로 관리합니다.',
    waitingMetric: '대기',
    servingMetric: '호출',
    doneMetric: '완료',
    skippedMetric: '스킵',
    resetDailyQueue: '일일 대기열 초기화',
    lock: '잠금',
    activeCounterStation: '현재 담당 카운터',
    idle: '대기',
    callNextTicket: '다음 번호 호출',
    completeOrSkipFirst: '현재 호출 중인 번호를 먼저 완료/스킵하세요',
    noCustomersWaiting: '현재 대기 중인 손님이 없습니다',
    assignsOldestTo: '가장 오래 기다린 팀을 배정:',
    currentlyServing: '현재 응대 중',
    activeTicket: '호출된 번호',
    servingNow: '응대 중',
    customer: '고객명',
    partySize: '인원 / 테이블',
    timeSinceJoin: '경과 시간',
    markCompleted: '입장 완료',
    noShowSkip: '노쇼 / 건너뛰기',
    counterReadySuffix: '준비 완료',
    counterReadyWithWaiting:
      '위의 "다음 번호 호출" 버튼을 눌러 다음 팀을 불러주세요.',
    counterReadyEmpty:
      '현재 대기 중인 손님이 없습니다. /join에서 접수되면 자동으로 표시됩니다.',
    activeOnOtherCounters: '다른 카운터 응대 현황',
    waitingList: '대기 목록',
    oldestCalledNext: '먼저 온 순서대로 호출됩니다',
    partySingular: '팀',
    partyPlural: '팀',
    colTicket: '번호표',
    colCustomer: '고객명',
    colPartySize: '인원 / 테이블',
    colWaitingTime: '대기 시간',
    colJoinedAt: '접수 시각',
    nextTag: '#1 다음',
    noWaitingParties: '대기 중인 팀이 없습니다',
    waitingEmptyHint: '/join에서 번호표를 뽑으면 이곳에 즉시 표시됩니다.',
    resetModalTitle: '일일 대기열을 초기화할까요?',
    resetModalDesc:
      '모든 기기에서 대기·호출·완료·스킵 내역이 삭제되며 번호표가 다시 001번부터 시작됩니다. 이 작업은 되돌릴 수 없습니다.',
    cancel: '취소',
    confirmReset: '초기화 확인',
    resetting: '초기화 중...',
    queueStatusBoard: '실시간 대기 현황판',
    displaySubtitle:
      '화면에 내 번호표가 표시되면 해당 카운터로 이동해 주세요',
    enableSound: '알림음 켜기',
    soundOn: '소리 켜짐',
    nowServingHeading: '현재 호출 번호',
    nowServingSub: '카운터로 입장해 주세요',
    counterActive: '개 카운터 운영',
    countersActive: '개 카운터 운영',
    standByTitle: '호출 대기 중',
    noCustomersInQueue: '현재 대기 중인 손님이 없습니다.',
    waitingInLineSuffix: '대기 중입니다.',
    justCalled: '방금 호출',
    servingBadge: '호출 중',
    proceedToLabel: '이동 카운터',
    nextInLineHeading: '다음 대기 순서',
    upcomingTicketsSub: '입장 예정 번호표',
    noTicketsWaiting: '대기 중인 번호 없음',
    joinAnytimeAt: '언제든 접수 가능:',
    upNext: '다음 순서',
    moreWaitingSuffix: '팀 더 대기 중',
  },
  th: {
    liveSyncActive: 'ซิงค์คิวแบบเรียลไทม์',
    liveSyncShort: 'เรียลไทม์',
    poweredBy: 'Powered by QueueFlow • ซิงค์ทันทีผ่าน Supabase Realtime',
    joinTitle: 'รับบัตรคิว',
    digitalTicketTitle: 'บัตรคิวดิจิทัลของคุณ',
    joinSubtitle: 'กรอกชื่อและจำนวนคนด้านล่างเพื่อจองคิวของคุณ',
    ticketSubtitle:
      'เปิดหน้านี้ไว้ — ลำดับคิวของคุณจะอัปเดตอัตโนมัติแบบเรียลไทม์',
    currentlyWaiting: 'กำลังรอคิว',
    partyInLine: 'คิวที่รออยู่',
    partiesInLine: 'คิวที่รออยู่',
    estWait: 'เวลารอโดยประมาณ',
    mins: 'นาที',
    min: 'นาที',
    yourName: 'ชื่อของคุณ',
    namePlaceholder: 'เช่น สมชาย ใจดี',
    nameRequired: 'กรุณากรอกชื่อของคุณเพื่อรับบัตรคิว',
    minOnePerson: 'กรุณาระบุจำนวนอย่างน้อย 1 คน',
    numberOfPeople: 'จำนวนคน',
    prefixRuleHint: '1–2: A • 3–4: B • 5+: C',
    personUnit: 'คน',
    peopleUnit: 'คน',
    tableUnit: 'โต๊ะ',
    tablesUnit: 'โต๊ะ',
    ticketPrefixLabel: 'หมวดบัตรคิว',
    getQueueTicket: 'รับบัตรคิว',
    issuingTicket: 'กำลังออกบัตรคิว...',
    queueTicket: 'บัตรคิว',
    joinedAtPrefix: 'รับคิวเวลา',
    ticketNumber: 'หมายเลขคิว',
    aheadOfYou: 'คิวก่อนหน้าคุณ',
    groupAhead: 'คิวก่อนหน้า',
    groupsAhead: 'คิวก่อนหน้า',
    estWaitTime: 'เวลารอโดยประมาณ',
    perGroupSuffix: '/ คิว',
    statusWaiting: 'กำลังรอคิว',
    statusServing: 'ถึงคิวของคุณแล้ว',
    statusCompleted: 'เสร็จสิ้น',
    statusSkipped: 'ข้ามคิว',
    counterLabel: 'เคาน์เตอร์',
    itsYourTurn: 'ถึงคิวของคุณแล้ว!',
    proceedToCounter: 'กรุณาไปที่เคาน์เตอร์',
    proceedToCounterGeneric: 'กรุณาไปที่เคาน์เตอร์บริการได้เลย',
    serviceCompleteTitle: 'ให้บริการเสร็จสิ้น',
    serviceCompleteDesc:
      'ขอบคุณที่ใช้บริการ! คุณสามารถกดรับบัตรคิวใหม่ได้ตลอดเวลา',
    ticketSkippedTitle: 'ถูกข้ามคิว (ไม่มาแสดงตัว)',
    ticketSkippedDesc:
      'กรุณาติดต่อพนักงาน หรือกดรับบัตรคิวใหม่อีกครั้ง',
    nextInLineTitle: 'คุณเป็นคิวถัดไป!',
    nextInLineDesc:
      'ไม่มีคิวก่อนหน้าคุณแล้ว กรุณารอใกล้ๆ เพื่อไม่ให้พลาดการเรียกคิว',
    getNewTicket: 'รับบัตรคิวใหม่',
    leaveQueue: 'ยกเลิกคิว',
    leavingQueue: 'กำลังยกเลิกคิว...',
    staffAccess: 'สำหรับพนักงาน',
    staffAccessDesc: 'หน้าสำหรับพนักงาน กรุณากรอกรหัสผ่าน',
    staffPasscode: 'รหัสผ่านพนักงาน',
    enterPasscode: 'กรอกรหัสผ่าน',
    wrongPasscode: 'รหัสผ่านไม่ถูกต้อง กรุณาลองใหม่อีกครั้ง',
    unlockDashboard: 'เข้าสู่แดชบอร์ด',
    staffDashboard: 'แดชบอร์ดพนักงาน',
    staffDashboardDesc:
      'จัดการเคาน์เตอร์ เรียกคิวลูกค้า และอัปเดตสถานะแบบเรียลไทม์',
    waitingMetric: 'รอคิว',
    servingMetric: 'กำลังเรียก',
    doneMetric: 'เสร็จสิ้น',
    skippedMetric: 'ข้ามคิว',
    resetDailyQueue: 'รีเซ็ตคิวประจำวัน',
    lock: 'ล็อก',
    activeCounterStation: 'เคาน์เตอร์ที่กำลังดูแล',
    idle: 'ว่าง',
    callNextTicket: 'เรียกคิวถัดไป',
    completeOrSkipFirst: 'กรุณาปิดงานหรือข้ามคิวปัจจุบันก่อน',
    noCustomersWaiting: 'ยังไม่มีลูกค้าที่รอคิว',
    assignsOldestTo: 'เรียกคิวที่รอนานที่สุดไปที่',
    currentlyServing: 'กำลังให้บริการ',
    activeTicket: 'คิวปัจจุบัน',
    servingNow: 'กำลังให้บริการ',
    customer: 'ชื่อลูกค้า',
    partySize: 'จำนวนคน / โต๊ะ',
    timeSinceJoin: 'เวลารอสะสม',
    markCompleted: 'เสร็จสิ้นบริการ',
    noShowSkip: 'ไม่มา / ข้ามคิว',
    counterReadySuffix: 'พร้อมให้บริการ',
    counterReadyWithWaiting:
      'กดปุ่ม "เรียกคิวถัดไป" ด้านบนเพื่อเรียกคิวต่อไป',
    counterReadyEmpty:
      'ยังไม่มีลูกค้าในคิว ลูกค้าที่สมัครผ่าน /join จะแสดงที่นี่ทันที',
    activeOnOtherCounters: 'เคาน์เตอร์อื่นที่กำลังให้บริการ',
    waitingList: 'รายการรอคิว',
    oldestCalledNext: 'คิวที่มาก่อนจะถูกเรียกก่อน',
    partySingular: 'คิว',
    partyPlural: 'คิว',
    colTicket: 'บัตรคิว',
    colCustomer: 'ลูกค้า',
    colPartySize: 'จำนวนคน / โต๊ะ',
    colWaitingTime: 'เวลารอ',
    colJoinedAt: 'เวลาที่รับคิว',
    nextTag: '#1 ถัดไป',
    noWaitingParties: 'ไม่มีลูกค้าในรายการรอคิว',
    waitingEmptyHint: 'ลูกค้าที่รับคิวจาก /join จะแสดงที่นี่ทันที',
    resetModalTitle: 'รีเซ็ตคิวประจำวันใช่ไหม?',
    resetModalDesc:
      'การดำเนินการนี้จะล้างคิวทั้งหมดในทุกอุปกรณ์และรีเซ็ตเลขคิวกลับไปเริ่มที่ 001 ใหม่ ไม่สามารถย้อนกลับได้',
    cancel: 'ยกเลิก',
    confirmReset: 'ยืนยันรีเซ็ต',
    resetting: 'กำลังรีเซ็ต...',
    queueStatusBoard: 'กระดานสถานะคิว',
    displaySubtitle:
      'กรุณาดูหมายเลขบัตรคิวของคุณและไปที่เคาน์เตอร์ที่กำหนด',
    enableSound: 'เปิดเสียงแจ้งเตือน',
    soundOn: 'เปิดเสียงแล้ว',
    nowServingHeading: 'กำลังเรียกคิว',
    nowServingSub: 'เชิญหมายเลขคิวต่อไปนี้ที่เคาน์เตอร์',
    counterActive: 'เคาน์เตอร์เปิด',
    countersActive: 'เคาน์เตอร์เปิด',
    standByTitle: 'รอเรียกคิวถัดไป',
    noCustomersInQueue: 'ขณะนี้ไม่มีลูกค้าในคิว',
    waitingInLineSuffix: 'กำลังรอคิวอยู่',
    justCalled: 'เพิ่งเรียก',
    servingBadge: 'กำลังเรียก',
    proceedToLabel: 'เชิญที่',
    nextInLineHeading: 'คิวถัดไป',
    upcomingTicketsSub: 'หมายเลขคิวที่รอเรียก',
    noTicketsWaiting: 'ไม่มีคิวที่รออยู่',
    joinAnytimeAt: 'รับบัตรคิวได้ตลอดเวลาที่',
    upNext: 'คิวถัดไป',
    moreWaitingSuffix: 'คิวที่รอเพิ่มเติม',
  },
} as const;

export type TranslationKeys = (typeof TRANSLATIONS)['en'];

interface I18nContextValue {
  lang: Language;
  setLang: (lang: Language) => void;
  t: TranslationKeys;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [lang, setLangState] = useState<Language>(detectInitialLanguage);

  const setLang = (next: Language) => {
    setLangState(next);
    if (typeof window !== 'undefined') {
      sessionStorage.setItem(LANG_SESSION_KEY, next);
    }
  };

  return (
    <I18nContext.Provider
      value={{
        lang,
        setLang,
        t: TRANSLATIONS[lang] as TranslationKeys,
      }}
    >
      {children}
    </I18nContext.Provider>
  );
};

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error('useI18n must be used inside LanguageProvider');
  }
  return ctx;
}

export function formatBranchLabel(storeId: string, lang: Language): string {
  const isNumeric = /^\d+$/.test(storeId);
  if (lang === 'ko') {
    return isNumeric ? `${storeId}호점` : `${storeId} 지점`;
  }
  if (lang === 'th') {
    return `สาขา ${storeId}`;
  }
  return `Branch ${storeId}`;
}

export function formatPartySizeForDisplay(
  rawPartySize: string,
  lang: Language
): string {
  const match = rawPartySize.match(/(\d+)\s*(?:person|people|명|คน)(?:\s*\((\d+)\s*(?:table|tables|테이블|โต๊ะ)\))?/i);
  if (!match) return rawPartySize;

  const people = parseInt(match[1], 10);
  const tables = match[2]
    ? parseInt(match[2], 10)
    : 1 + Math.floor(Math.max(1, people) / 5);

  if (lang === 'ko') {
    return `${people}명 (${tables}테이블)`;
  }
  if (lang === 'th') {
    return `${people} คน (${tables} โต๊ะ)`;
  }
  const pWord = people === 1 ? 'person' : 'people';
  const tWord = tables === 1 ? 'table' : 'tables';
  return `${people} ${pWord} (${tables} ${tWord})`;
}

export const LanguageSwitcher: React.FC<{ compact?: boolean }> = ({
  compact = false,
}) => {
  const { lang, setLang } = useI18n();

  return (
    <div
      className="inline-flex items-center gap-1 rounded-2xl bg-[#0b1329] p-1 ring-1 ring-amber-400/25 shadow-sm"
      role="group"
      aria-label="Language selector"
    >
      <span className="pl-2 pr-1 text-amber-300/80">
        <Globe className="h-3.5 w-3.5" />
      </span>
      {LANGUAGE_OPTIONS.map((option) => {
        const active = lang === option.code;
        return (
          <button
            key={option.code}
            type="button"
            onClick={() => setLang(option.code)}
            className={`rounded-xl font-semibold transition cursor-pointer ${
              compact ? 'px-2.5 py-1 text-xs' : 'px-3 py-1.5 text-xs'
            } ${
              active
                ? 'bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 font-bold shadow-xs'
                : 'text-slate-300 hover:text-amber-200'
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
};
