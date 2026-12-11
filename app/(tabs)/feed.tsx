import React, { useState, useRef, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { View, Text, StyleSheet, Dimensions, Pressable, ScrollView, Modal, TextInput, Image } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { C, shadow } from '../../constants/theme';
import { useApp } from '../../context/AppContext';
import PetAvatar from '../../components/PetAvatar';

const { height: SCREEN_H, width: SCREEN_W } = Dimensions.get('window');

interface PostItem {
  id: string;
  petName: string;
  ownerName: string;
  caption: string;
  emoji: string;
  photo?: string;
  likes: number;
  comments: string[];
  badge: string;
  badgeRed?: boolean;
}

const INITIAL_POSTS: PostItem[] = [
  {
    id: '1',
    petName: 'Biscuit',
    ownerName: 'Sarah Jenkins',
    caption: 'Afternoon walk at the park! SafeNet tag active 🐾✨',
    emoji: '🐕',
    likes: 124,
    comments: ['Super cute dog!', 'Tag looks great!'],
    badge: '🟢 Safe & Verified',
  },
  {
    id: '2',
    petName: 'Luna',
    ownerName: 'Mark R.',
    caption: 'Spotted near Sector 4 backyards! Please scan tag if you see her.',
    emoji: '🐈',
    likes: 88,
    comments: ['I live near Sector 4, keeping an eye out!'],
    badge: '🚨 Active Alert',
    badgeRed: true,
  },
];

const GRADS = ['#065f46', '#9a3412', '#3730a3', '#9d174d', '#0c4a6e', '#4d7c0f'];
const tint = (id: string) => GRADS[[...id].reduce((a, c) => a + c.charCodeAt(0), 0) % GRADS.length];

export default function FeedScreen() {
  const ins = useSafeAreaInsets();
  const router = useRouter();
  const { owner, activePet } = useApp();

  const [posts, setPosts] = useState<PostItem[]>(INITIAL_POSTS);
  const [filter, setFilter] = useState<'all' | 'mine'>('all');
  const [loaded, setLoaded] = useState(false);
  // Posts survive an app restart.
  useEffect(() => {
    AsyncStorage.getItem('scanimals_posts').then((x) => { if (x) setPosts(JSON.parse(x)); }).catch(() => {}).finally(() => setLoaded(true));
  }, []);
  useEffect(() => {
    if (loaded) AsyncStorage.setItem('scanimals_posts', JSON.stringify(posts)).catch(() => {});
  }, [posts, loaded]);
  const [likedMap, setLikedMap] = useState<{ [key: string]: boolean }>({});
  const [activeCommentsPost, setActiveCommentsPost] = useState<PostItem | null>(null);
  const [commentInput, setCommentInput] = useState('');

  const [showCreatePost, setShowCreatePost] = useState(false);
  const [newCaption, setNewCaption] = useState('');

  const [h, setH] = useState(0);
  const [burst, setBurst] = useState<string | null>(null);
  const lastTap = useRef({ id: '', t: 0 });
  // Double-tap a clip to like it.
  const onMediaPress = (id: string) => {
    const now = Date.now();
    if (lastTap.current.id === id && now - lastTap.current.t < 300) {
      setLikedMap((m) => ({ ...m, [id]: true }));
      setBurst(id);
      setTimeout(() => setBurst(null), 700);
    }
    lastTap.current = { id, t: now };
  };

  const shown = filter === 'mine' ? posts.filter((p) => p.ownerName === (owner?.name || 'Owner')) : posts;

  const toggleLike = (id: string) => {
    setLikedMap((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleAddComment = () => {
    if (!commentInput.trim() || !activeCommentsPost) return;
    setPosts((prev) =>
      prev.map((p) =>
        p.id === activeCommentsPost.id ? { ...p, comments: [...p.comments, `${owner?.name}: ${commentInput}`] } : p
      )
    );
    setCommentInput('');
  };

  const handleCreatePost = () => {
    if (!newCaption.trim()) return;
    const created: PostItem = {
      id: Date.now().toString(),
      petName: activePet?.name || 'Pet',
      ownerName: owner?.name || 'Owner',
      caption: newCaption,
      emoji: activePet?.emo || '🐾',
      photo: activePet?.photo,
      likes: 1,
      comments: [],
      badge: '🟢 Verified Clip',
    };
    setPosts([created, ...posts]);
    setNewCaption('');
    setShowCreatePost(false);
  };

  return (
    <View style={s.container}>
      <View style={[s.topBar, { top: ins.top + 10 }]}>
        <View style={s.filters}>
          {([['all', 'For you'], ['mine', 'My pets']] as const).map(([k, label]) => (
            <Pressable key={k} onPress={() => setFilter(k)} hitSlop={8}>
              <Text style={[s.topTitle, filter !== k && { opacity: 0.55 }]}>{label}</Text>
              {filter === k && <View style={s.underline} />}
            </Pressable>
          ))}
        </View>
        <Pressable style={s.postBtn} onPress={() => setShowCreatePost(true)}>
          <Text style={s.postBtnTxt}>＋ Post</Text>
        </Pressable>
      </View>

      <View style={{ flex: 1 }} onLayout={(e) => setH(e.nativeEvent.layout.height)}>
        {h > 0 && (
          <ScrollView pagingEnabled decelerationRate="fast" showsVerticalScrollIndicator={false}>
            {shown.length === 0 && (
              <View style={[s.clip, { height: h, backgroundColor: '#064e3b', padding: 32, gap: 12 }]}>
                <Text style={{ fontSize: 72 }}>🎬</Text>
                <Text style={s.emptyTitle}>No clips from your pets yet</Text>
                <Text style={s.emptySub}>Share a moment and it will show up here.</Text>
                <Pressable style={s.postBtn} onPress={() => setShowCreatePost(true)}><Text style={s.postBtnTxt}>＋ Post a clip</Text></Pressable>
              </View>
            )}
            {shown.map((post) => {
              const isLiked = likedMap[post.id];
              const currentLikes = post.likes + (isLiked ? 1 : 0);
              return (
                <Pressable key={post.id} onPress={() => onMediaPress(post.id)} style={[s.clip, { height: h, backgroundColor: tint(post.id) }]}>
                  {post.photo ? <Image source={{ uri: post.photo }} style={StyleSheet.absoluteFill} resizeMode="cover" /> : <Text style={s.bigEmoji}>{post.emoji}</Text>}
                  {burst === post.id && <Text style={s.burst}>❤️</Text>}
                  <View style={s.scrimA} pointerEvents="none" />
                  <View style={s.scrimB} pointerEvents="none" />

                  <View style={[s.badgeBox, { top: ins.top + 64 }]}>
                    <Text style={[s.badgeText, post.badgeRed && { color: C.redInk }]}>{post.badge}</Text>
                  </View>

                  <View style={s.floatingActions}>
                    <Pressable style={s.actionBtn} onPress={() => toggleLike(post.id)} hitSlop={6}>
                      <View style={s.actionCircle}><Text style={{ fontSize: 26 }}>{isLiked ? '❤️' : '🤍'}</Text></View>
                      <Text style={s.actionTxt}>{currentLikes}</Text>
                    </Pressable>
                    <Pressable style={s.actionBtn} onPress={() => setActiveCommentsPost(post)} hitSlop={6}>
                      <View style={s.actionCircle}><Text style={{ fontSize: 26 }}>💬</Text></View>
                      <Text style={s.actionTxt}>{post.comments.length}</Text>
                    </Pressable>
                    <Pressable style={s.actionBtn} onPress={() => router.push('/finder-view')} hitSlop={6}>
                      <View style={s.actionCircle}><Text style={{ fontSize: 26 }}>🪪</Text></View>
                      <Text style={s.actionTxt}>Scan tag</Text>
                    </Pressable>
                  </View>

                  <View style={s.captionOverlay} pointerEvents="none">
                    <View style={s.authorRow}>
                      <PetAvatar emo={post.emoji} photo={post.photo} size={36} />
                      <Text style={s.authorTxt}>@{post.petName}</Text>
                      <Text style={s.ownerTxt}>· {post.ownerName}</Text>
                    </View>
                    <Text style={s.captionTxt}>{post.caption}</Text>
                  </View>
                </Pressable>
              );
            })}
          </ScrollView>
        )}
      </View>

      <Modal visible={!!activeCommentsPost} animationType="slide" transparent>
        <View style={s.drawerOverlay}>
          <View style={s.drawerCard}>
            <View style={s.drawerHeader}>
              <Text style={s.drawerTitle}>Comments ({activeCommentsPost?.comments.length})</Text>
              <Pressable onPress={() => setActiveCommentsPost(null)}>
                <Text style={{ fontSize: 18 }}>✕</Text>
              </Pressable>
            </View>

            <ScrollView style={{ maxHeight: 250 }}>
              {activeCommentsPost?.comments.map((c, i) => (
                <Text key={i} style={s.commentItem}>{c}</Text>
              ))}
            </ScrollView>

            <View style={s.commentInputRow}>
              <TextInput
                style={s.input}
                placeholder="Add a comment..."
                value={commentInput}
                onChangeText={setCommentInput}
              />
              <Pressable style={s.sendBtn} onPress={handleAddComment}>
                <Text style={{ color: '#fff', fontWeight: '700' }}>Send</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={showCreatePost} animationType="slide" transparent>
        <View style={s.drawerOverlay}>
          <View style={s.drawerCard}>
            <Text style={s.drawerTitle}>Post Your Clip / Sighting</Text>
            <TextInput
              style={[s.input, { height: 80 }]}
              placeholder="Write a caption for your pet clip..."
              multiline
              value={newCaption}
              onChangeText={setNewCaption}
            />
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
              <Pressable style={[s.sendBtn, { backgroundColor: '#666' }]} onPress={() => setShowCreatePost(false)}>
                <Text style={{ color: '#fff' }}>Cancel</Text>
              </Pressable>
              <Pressable style={s.sendBtn} onPress={handleCreatePost}>
                <Text style={{ color: '#fff', fontWeight: '700' }}>Publish Clip</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  topBar: { position: 'absolute', left: 16, right: 16, zIndex: 10, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  filters: { flexDirection: 'row', gap: 20 },
  underline: { height: 3, borderRadius: 2, backgroundColor: '#fff', marginTop: 3 },
  emptyTitle: { color: '#fff', fontSize: 20, fontWeight: '900', textAlign: 'center' },
  emptySub: { color: 'rgba(255,255,255,0.8)', fontSize: 14, textAlign: 'center' },
  topTitle: { color: '#fff', fontSize: 20, fontWeight: '900', textShadowColor: 'rgba(0,0,0,0.4)', textShadowRadius: 6 },
  postBtn: { backgroundColor: '#fff', paddingHorizontal: 16, minHeight: 40, justifyContent: 'center', borderRadius: 999, ...shadow },
  postBtnTxt: { color: C.pri, fontWeight: '900', fontSize: 13 },
  clip: { width: SCREEN_W, justifyContent: 'center', alignItems: 'center' },
  bigEmoji: { fontSize: 150 },
  burst: { position: 'absolute', fontSize: 110 },
  scrimA: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 260, backgroundColor: 'rgba(0,0,0,0.22)' },
  scrimB: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 140, backgroundColor: 'rgba(0,0,0,0.25)' },
  badgeBox: { position: 'absolute', left: 16, backgroundColor: 'rgba(255,255,255,0.92)', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999 },
  badgeText: { fontSize: 12, fontWeight: '800', color: C.ink },
  floatingActions: { position: 'absolute', right: 12, bottom: 36, alignItems: 'center', gap: 18 },
  actionBtn: { alignItems: 'center', gap: 4 },
  actionCircle: { width: 52, height: 52, borderRadius: 26, backgroundColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center' },
  actionTxt: { color: '#fff', fontSize: 12, fontWeight: '800' },
  captionOverlay: { position: 'absolute', left: 16, bottom: 36, right: 88, gap: 8 },
  authorRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  avatar: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#fff', borderWidth: 2, borderColor: '#34d399', alignItems: 'center', justifyContent: 'center' },
  authorTxt: { color: '#fff', fontSize: 16, fontWeight: '900' },
  ownerTxt: { color: 'rgba(255,255,255,0.75)', fontSize: 12 },
  captionTxt: { color: '#fff', fontSize: 14, lineHeight: 20 },
  drawerOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  drawerCard: { backgroundColor: C.card, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, gap: 12 },
  drawerHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  drawerTitle: { fontSize: 18, fontWeight: '800', color: C.ink },
  commentItem: { paddingVertical: 6, borderBottomWidth: 1, borderColor: C.line, fontSize: 13, color: C.ink },
  commentInputRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  input: { flex: 1, borderWidth: 1, borderColor: C.line, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8, backgroundColor: C.field },
  sendBtn: { backgroundColor: C.pri, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 12 },
});