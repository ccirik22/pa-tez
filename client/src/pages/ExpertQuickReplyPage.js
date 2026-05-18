import React from 'react';

const pageStyle = {
  minHeight: '100vh',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: '20px',
  background: '#f5f7fb'
};

const cardStyle = {
  width: '100%',
  maxWidth: '680px',
  background: '#fff',
  borderRadius: '12px',
  padding: '20px',
  boxShadow: '0 8px 28px rgba(0,0,0,0.08)'
};

function ExpertQuickReplyPage() {
  return (
    <div style={pageStyle}>
      <div style={cardStyle}>
        <h2 style={{ marginTop: 0 }}>Uyari</h2>
        <p style={{ color: '#555' }}>
          E-posta hizli yanit sayfasi kaldirildi. Uzmana Sor yanitlari artik tamamen uygulama icinden
          uzman (hoca) hesabiyla gonderilir.
        </p>
        <div style={{ padding: '12px', background: '#fff3cd', borderRadius: '8px' }}>
          Lutfen uzman hesabiyla giris yapip <strong>Uzmana Sor</strong> ekranindaki uzman kutusundan cevaplayin.
        </div>
        <p style={{ marginTop: '14px', color: '#2e7d32', fontWeight: 600 }}>
          Bu sayfayi kapatabilirsiniz.
        </p>
      </div>
    </div>
  );
}

export default ExpertQuickReplyPage;
