import * as React from 'npm:react@18.3.1'
import {
  Body, Button, Container, Head, Heading, Html, Hr, Preview, Section, Text,
} from 'npm:@react-email/components@0.0.22'
import type { TemplateEntry } from './registry.ts'

interface Props {
  managerName?: string
  teamName?: string
  message?: string
  uploadUrl?: string | null
  uploadExpiresAt?: string
}

const TournamentTeamSheetMessageEmail = ({ managerName, teamName, message, uploadUrl, uploadExpiresAt }: Props) => (
  <Html lang="en" dir="ltr">
    <Head />
    <Preview>{uploadUrl ? `Action needed for ${teamName || 'your team'} - Grassroots Cup` : `Grassroots Cup message for ${teamName || 'your team'}`}</Preview>
    <Body style={main}>
      <Container style={container}>
        <Section style={headerSection}>
          <Heading style={h1}>Peterborough Athletic FC</Heading>
          <Text style={subheader}>PAFC Grassroots Cup</Text>
        </Section>
        <Hr style={divider} />
        <Heading style={h2}>Hi {managerName || 'Coach'},</Heading>
        <Text style={text}>
          The organisers have sent a message about <strong>{teamName || 'your team'}</strong>.
        </Text>
        <Section style={messageBox}>
          <Text style={messageText}>{message || 'Please check your Grassroots Cup entry.'}</Text>
        </Section>
        {uploadUrl ? (
          <>
            <Section style={uploadBox}>
              <Text style={uploadTitle}>Replacement team sheet</Text>
              <Text style={text}>
                Upload your official FA registration sheet showing a clear photo and name for every player in your tournament squad. This replaces the sheet on your existing entry. You do not need to enter again or pay again.
              </Text>
              <Button href={uploadUrl} style={button}>Upload replacement team sheet</Button>
              <Text style={smallText}>
                This private link is for {teamName || 'your team'} and expires{uploadExpiresAt ? ` on ${uploadExpiresAt}` : ' in 7 days'}. It stops working after a successful upload.
              </Text>
            </Section>
            <Text style={smallText}>
              If the button does not work, paste this link into your browser:<br />
              <span style={linkText}>{uploadUrl}</span>
            </Text>
          </>
        ) : null}
        <Text style={text}>If you have any questions, please contact the PAFC Grassroots Cup organisers.</Text>
        <Text style={footer}>Peterborough Athletic FC</Text>
      </Container>
    </Body>
  </Html>
)

export const template = {
  component: TournamentTeamSheetMessageEmail,
  subject: (data: Record<string, any>) => data.uploadUrl
    ? `Action needed: ${data.teamName || 'your team'} Grassroots Cup team sheet`
    : `Grassroots Cup message for ${data.teamName || 'your team'}`,
  displayName: 'Grassroots Cup team sheet message',
  previewData: {
    managerName: 'Alex',
    teamName: 'Example FC U10',
    message: 'Please upload your official FA registration sheet showing a clear photo and name for every player.',
    uploadUrl: 'https://www.pa-fc.uk/tournament/team-sheet?token=00000000-0000-4000-8000-000000000000',
    uploadExpiresAt: '7 January 2027',
  },
} satisfies TemplateEntry

const main = { backgroundColor: '#ffffff', fontFamily: "'Inter', Arial, sans-serif" }
const container = { padding: '20px 25px', maxWidth: '600px', margin: '0 auto' }
const headerSection = { textAlign: 'center' as const, padding: '20px 0 10px' }
const h1 = { fontSize: '22px', fontWeight: '700', color: '#b8860b', fontFamily: "'Oswald', Arial, sans-serif", textTransform: 'uppercase' as const, letterSpacing: '0.05em', margin: '0' }
const subheader = { fontSize: '12px', color: '#888888', textTransform: 'uppercase' as const, letterSpacing: '0.1em', margin: '4px 0 0' }
const h2 = { fontSize: '18px', fontWeight: '600', color: '#1a1a1a', margin: '20px 0 10px' }
const divider = { borderColor: '#e5e5e5', margin: '10px 0' }
const text = { fontSize: '14px', color: '#55575d', lineHeight: '1.6', margin: '0 0 16px' }
const messageBox = { backgroundColor: '#f8f8f8', borderLeft: '4px solid #b8860b', padding: '14px 18px', margin: '16px 0' }
const messageText = { fontSize: '14px', color: '#1a1a1a', lineHeight: '1.6', whiteSpace: 'pre-line' as const, margin: '0' }
const uploadBox = { backgroundColor: '#fdf6e3', border: '1px solid #e5d6a0', borderRadius: '8px', padding: '16px 20px', margin: '16px 0', textAlign: 'center' as const }
const uploadTitle = { fontSize: '15px', fontWeight: '700', color: '#1a1a1a', textTransform: 'uppercase' as const, letterSpacing: '0.05em', margin: '0 0 12px' }
const button = { backgroundColor: '#141414', color: '#ffd700', padding: '14px 28px', borderRadius: '4px', textDecoration: 'none', fontWeight: '700', fontSize: '14px', fontFamily: "'Oswald', Arial, sans-serif", textTransform: 'uppercase' as const, letterSpacing: '0.05em', display: 'inline-block' as const }
const smallText = { fontSize: '12px', color: '#777777', lineHeight: '1.5', margin: '12px 0 0' }
const linkText = { wordBreak: 'break-all' as const, color: '#b8860b' }
const footer = { fontSize: '12px', color: '#999999', margin: '30px 0 0' }
